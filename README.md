# КРАСНЫЙ ГОРОД

Скачать: раздел **Releases** справа — exe для Windows, apk для Android, html для браузера.

- `krasny-gorod.html` + `version.json` — отсюда exe-версия берёт обновления (кнопка в меню игры).
- `app/` — оболочка exe (Electron), `mobile/` — оболочка apk (Capacitor).
- Релиз собирается сам (`.github/workflows/release.yml`) при push тега `vNN`.
