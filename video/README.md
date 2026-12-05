# Ролики для раздела «Наши ролики» (medialab.html)

## Как добавить ролик
1. Положите mp4 в эту папку, например `video/moe-mesto.mp4` (и, по желанию, обложку `video/moe-mesto.jpg`).
2. В `medialab.html` в массив `VIDEOS` в начале скрипта добавьте объект:
```js
{ type: "mp4", src: "video/moe-mesto.mp4", poster: "video/moe-mesto.jpg",
  insta: "https://www.instagram.com/reel/XXXX/",
  title: { ru: "…", fi: "…", uk: "…", en: "…" },
  desc:  { ru: "…", fi: "…", uk: "…", en: "…" } }
```
Ролик с YouTube: `{ type: "youtube", id: "ID_ролика", insta: "…", title: {…}, desc: {…} }`.
Карточку-заглушку (с пустым `src`) после этого можно удалить.

## Размер файла
Видео играет само у каждого посетителя, поэтому тяжёлый файл тормозит страницу и тратит мобильный трафик.
- Хорошо: до **~8 МБ** на ролик (H.264, 720×1280, 30–60 сек).
- Предел загрузки через сайт GitHub — 25 МБ, жёсткий предел репозитория — 100 МБ на файл.
- Если файл больше ~10 МБ — лучше сжать или выложить на YouTube и использовать `type: "youtube"`.

Сжать можно так (ffmpeg):
```
ffmpeg -i input.mp4 -vf "scale=720:-2" -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 96k -movflags +faststart output.mp4
```
