#!/usr/bin/env python3
"""Transcripción local y montaje horizontal de una lista de cortes verificada."""
import argparse
import json
import math
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

import av


def ffmpeg():
    binary = os.getenv("FFMPEG") or shutil.which("ffmpeg")
    if not binary:
        import imageio_ffmpeg
        binary = imageio_ffmpeg.get_ffmpeg_exe()
    return binary


def inspect_media(source):
    with av.open(str(source)) as container:
        if not container.streams.video or not container.streams.audio:
            raise ValueError("Se requiere video con audio.")
        video, audio = container.streams.video[0], container.streams.audio[0]
        times = [float(s.duration * s.time_base) for s in (video, audio)
                 if s.duration is not None]
        if container.duration is not None:
            times.append(container.duration / av.time_base)
        if not times or min(times) <= 0:
            raise ValueError("No se pudo verificar la duración.")
        return video.width, video.height, min(times), max(times) - min(times)


def transcribe(args):
    from faster_whisper import WhisperModel
    model = WhisperModel(args.modelo, device="cpu", compute_type="int8",
                         local_files_only=not args.descargar)
    segments, _ = model.transcribe(str(args.fuente), language=args.idioma,
                                   word_timestamps=True, condition_on_previous_text=False)
    with args.salida.open("x", encoding="utf-8") as out:
        for s in segments:
            entry = {"desde": s.start, "hasta": s.end, "texto": s.text.strip(),
                     "palabras": [[w.start, w.end, w.word, round(w.probability, 3)]
                                  for w in s.words or []]}
            print(json.dumps(entry, ensure_ascii=False), file=out, flush=True)


def parse_plan(plan, duration):
    if not isinstance(plan, list) or not plan:
        raise ValueError("Usa una lista de tramos en orden de montaje.")
    cuts = []
    for i, pair in enumerate(plan, 1):
        if (not isinstance(pair, list) or len(pair) != 2 or
                any(type(x) not in (int, float) or not math.isfinite(x) for x in pair)):
            raise ValueError(f"Tramo {i} inválido. Usa [inicio, fin] en segundos.")
        start, end = pair
        if not 0 <= start < end <= duration or end - start < 0.1:
            raise ValueError(f"Tramo {i} fuera de rango, invertido o menor a 0.1 s.")
        cuts.append((start, round((end - start) * 30)))
    return cuts


def graph(cuts):
    filters, streams = [], []
    for i, (_, frames) in enumerate(cuts):
        # Trabajar a 30 fps y 48 kHz permite sincronizar cada cuadro con 1600 muestras.
        filters.append(
            f"[{i}:v:0]setpts=PTS-STARTPTS,fps=30,"
            "scale=1920:1080:force_original_aspect_ratio=decrease:force_divisible_by=2,"
            "setsar=1,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,format=yuv420p,"
            f"trim=end_frame={frames},setpts=PTS-STARTPTS[v{i}]")
        filters.append(
            f"[{i}:a:0]aresample=48000,aformat=channel_layouts=stereo,"
            f"atrim=end_sample={frames*1600},asetpts=PTS-STARTPTS,"
            f"afade=t=in:d=0.005,afade=t=out:st={frames/30-0.01:.6f}:d=0.01[a{i}]")
        streams.append(f"[v{i}][a{i}]")
    filters.append("".join(streams) + f"concat=n={len(cuts)}:v=1:a=1[video][mix]")
    filters.append("[mix]alimiter=limit=0.82:level=false:latency=true[audio]")
    return ";".join(filters)


def assemble(args):
    width, height, duration, _ = inspect_media(args.fuente)
    if width <= height:
        raise ValueError("Se necesita una composición horizontal antes del montaje.")
    cuts = parse_plan(json.loads(args.plan.read_text(encoding="utf-8")), duration)
    total = sum(n for _, n in cuts) / 30
    print(f"{len(cuts)} tramos · {total:.3f} s · 1920×1080 · 30 fps")
    if args.accion == "validar":
        return
    if args.salida.suffix.lower() != ".mp4":
        raise ValueError("El archivo de salida debe terminar en .mp4")
    with tempfile.TemporaryDirectory(dir=args.salida.parent) as folder:
        tmp = Path(folder) / "render.mp4"
        base = [ffmpeg(), "-nostdin", "-v", "error", "-xerror"]
        cmd = base.copy()
        for start, frames in cuts:
            cmd += ["-threads", "2", "-ss", str(start), "-t", f"{frames/30+0.1:.6f}",
                    "-i", str(args.fuente)]
        cmd += ["-filter_complex_threads", "3", "-filter_complex", graph(cuts),
                "-map", "[video]", "-map", "[audio]", "-map_metadata", "-1",
                "-map_chapters", "-1", "-c:v", "libx264", "-preset", "fast",
                "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                "-ar", "48000", "-movflags", "+faststart", str(tmp)]
        subprocess.run(cmd, check=True)
        w, h, actual, skew = inspect_media(tmp)
        if (w, h) != (1920, 1080) or abs(actual - total) > 0.08 or skew > 0.08:
            raise ValueError("Revisar resolución, duración o desfase de pistas.")
        subprocess.run(base + ["-i", str(tmp), "-map", "0:v:0", "-map", "0:a:0",
                               "-f", "null", "-"], check=True)
        os.link(tmp, args.salida)  # Publicar localmente solo si el nombre sigue libre.


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="accion", required=True)
    for name in ("transcribir", "validar", "montar"):
        p = sub.add_parser(name)
        p.add_argument("fuente", type=Path)
        if name == "transcribir":
            p.add_argument("--modelo", default="base")
            p.add_argument("--idioma", default="es")
            p.add_argument("--descargar", action="store_true", help="Permitir descargar el modelo")
        else:
            p.add_argument("plan", type=Path)
        if name != "validar":
            p.add_argument("salida", type=Path)
    args = parser.parse_args()
    if not args.fuente.is_file():
        parser.error("Falta la fuente local.")
    args.fuente = args.fuente.resolve()
    if hasattr(args, "salida") and os.path.lexists(args.salida):
        parser.error("El destino ya existe. Elige otro nombre.")
    try:
        if args.accion == "transcribir":
            transcribe(args)
        else:
            assemble(args)
    except (ValueError, OSError, RuntimeError, subprocess.CalledProcessError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
