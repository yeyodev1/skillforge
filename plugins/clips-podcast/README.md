# Clips de podcast

Convierte episodios largos en adelantos y clips horizontales 16:9. Permite pedir solo una selección con tiempos, preparar un teaser sin revelar el desenlace o editar varios cortes independientes. Incluye criterios para comparar ganchos, motivo para compartir, copy y revisión audiovisual.

## Instalación

**Claude Code** desde SkillForge

```text
/plugin marketplace add yeyodev1/skillforge
/plugin install clips-podcast@skillforge
```

**Codex** desde una copia de este repositorio, con la terminal en la raíz y el destino libre

```sh
mkdir -p "$HOME/.codex/skills"
cp -R plugins/clips-podcast/skills/clips-podcast "$HOME/.codex/skills/"
```

También puedes descomprimir el [ZIP de la skill](https://github.com/yeyodev1/skillforge/releases/download/clips-podcast-v1.0.0/clips-podcast.zip) en la carpeta de skills de Codex o importarlo en Claude si admite skills personalizadas. Inicia una conversación nueva tras instalar.

## Uso

- Codex — `$clips-podcast Solo selecciona cinco momentos de este episodio con tiempos y explica por qué se compartirían. Sin editar.`
- Claude Code — `/clips-podcast:clips-podcast Prepara un adelanto horizontal con los conductores y la invitada. Guarda la respuesta final para el estreno.`
- En ambos — «Saca tres reels horizontales del podcast. Quiero uno de humor, una historia y un debate. Incluye copy y tiempos».

La selección editorial funciona con la transcripción. Para exportar se necesita acceso local al video, Python, PyAV y FFmpeg. La transcripción automática usa faster-whisper. Consulta la [preparación del entorno](skills/clips-podcast/references/produccion.md) y los [ejemplos de montaje](skills/clips-podcast/references/montaje.md). La skill no publica en redes.
