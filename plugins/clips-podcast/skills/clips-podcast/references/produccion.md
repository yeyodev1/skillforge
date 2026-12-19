# Producción local

Resuelve `SKILL` como la carpeta que contiene el SKILL.md cargado, tanto en Codex como en Claude. Trabaja en un directorio del episodio con nombres versionados. Reutiliza el entorno privado si existe. Si hace falta instalar, usa Python 3.10–3.13 en un entorno aislado. El ayudante usa PyAV y FFmpeg con libx264 y AAC. Busca primero la variable FFMPEG, luego el ejecutable del sistema y finalmente imageio-ffmpeg.

```sh
VENV="$HOME/.local/share/skillforge/clips-podcast"
PY="$VENV/bin/python"
# Solo para preparar un entorno nuevo
python3 -m venv "$VENV"
"$PY" -m pip install 'av==16.1.0' 'imageio-ffmpeg>=0.6,<0.7' 'faster-whisper==1.2.1'
```

## Transcripción

Reutiliza una transcripción fiable de la misma edición. Para audio o video sin texto, ejecuta el comando siguiente. El modelo base se busca localmente. Cuando se permita descargar sus pesos y falten, añade `--descargar`. Para otro idioma cambia `--idioma`. El audio se procesa en el equipo.

```sh
"$PY" "$SKILL/scripts/podcast.py" transcribir episodio.mp4 episodio.jsonl --idioma es
```

Cada línea contiene desde, hasta, texto y palabras con tiempos y confianza. El reconocimiento puede confundir nombres, bromas y voces superpuestas. Comprueba las citas al oído. Una transcripción interrumpida puede estar incompleta. Verifica su cobertura antes de seleccionar.

## Plan y exportación

Crea un JSON por pieza. Cada par son segundos de la fuente, inicio incluido y final excluido. El orden de la lista es el montaje. Ejemplo ficticio de tres tramos que suman 19 segundos.

```json
[[84.2, 89.2], [23.0, 32.0], [125.5, 130.5]]
```

```sh
"$PY" "$SKILL/scripts/podcast.py" validar episodio.mp4 plan.json
# Solo para un encargo de producción de video
"$PY" "$SKILL/scripts/podcast.py" montar episodio.mp4 plan.json adelanto-v1.mp4
```

El ayudante corta una sola fuente horizontal con audio y píxel cuadrado. Usa la primera pista de cada tipo. Prepara aparte fuentes anamórficas, giradas, multipista o con desfase inicial. Mantiene la imagen completa con márgenes si hace falta. Redondea la duración al cuadro, reduce clics en las uniones, limita picos y verifica que las pistas decodifiquen y tengan la duración esperada. No sobrescribe una salida. Usa un disco local que admita enlaces físicos.

Los cortes se eligen editorialmente. Para añadir una placa externa, ajustar mezcla o crear subtítulos, usa los recursos autorizados y un editor local o FFmpeg. Si ya existe una firma limpia en el máster, puedes incluirla como último tramo. Para subtítulos opcionales, recalcula los tiempos en el orden final, revisa nombres y saltos de línea y entrega SRT o incrusta solo según el encargo. Revisa el archivo final después de cualquier cambio. El limitador no sustituye la escucha de la mezcla.

Si el entorno solo admite texto, entrega el plan con las rutas y comandos que correspondan. Distingue siempre entre plan, archivo generado y revisión audiovisual.
