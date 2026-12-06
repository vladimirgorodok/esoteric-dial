# Эзотерический циферблат

[![Build APK](https://github.com/vladimirgorodok/esoteric-dial/actions/workflows/build-apk.yml/badge.svg)](https://github.com/vladimirgorodok/esoteric-dial/actions/workflows/build-apk.yml)

Трактовка фигур (треугольников и квадратов) по цифровому циферблату.

## Что это

Автономное приложение без привязки к внешним платформам и аккаунтам.
Android-сборка (Capacitor) включает интерфейс внутрь APK.

## Установка (Android)

Готовый APK — на странице релиза:

**[Скачать Эзотерический циферблат APK](https://github.com/vladimirgorodok/esoteric-dial/releases/latest/download/esoteric-dial.apk)** · [все релизы](https://github.com/vladimirgorodok/esoteric-dial/releases)

APK собирается автоматически в GitHub Actions при каждом изменении
(workflow `build-apk.yml`) и прикладывается к релизу по тегу `v*`.

## Возможности

- Ввод последовательности цифр и построение фигуры.
- Трактовки треугольников и квадратов.
- Настройки отображения, тёмная тема.
- Полностью офлайн: без аккаунтов и сетевых запросов.

## Разработка

```bash
npm install
npm run dev        # http://localhost:3000
```

## Сборка сайта

```bash
npm run build      # статика в out/
```

## Сборка APK

```bash
npm run android
```

Готовый файл:

```
cap-android/android/app/build/outputs/apk/debug/app-debug.apk
```

## Значки и сплэш

Исходники в `assets/`: `icon.png` (с фоном), `foreground.png` (символ),
`splash.png`. Из них `android/make_graphics.py` рисует adaptive-значок (safe zone и themed-icon на Android 13+), круглый значок и сплэши для всех ориентаций с логотипом и названием.

## Технологии

Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, Capacitor 7.

## Лицензия

MIT — см. [LICENSE](LICENSE).
