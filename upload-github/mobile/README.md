# Fastx.IA Mobile (companion APK)

Versão mobile em React + Capacitor. Não inclui MCP, shell, arquivos locais nem Blender/Roblox locais — é o companion de chat, skills, temas e fundos.

## Estado atual

- `dist/` — site já compilado.
- `android/` — projeto Android gerado pelo Capacitor.
- Ainda **não há APK**: esta máquina não tem JDK/Android SDK.

## Opção 1 — build na nuvem (sem Android Studio)

1. Envie esta pasta para um repositório GitHub (mantendo `.github/workflows/build-apk.yml` na raiz do repo).
2. No GitHub, abra **Actions → Build APK Fastx.IA Mobile → Run workflow**.
3. Quando terminar, baixe o artefato `fastx-ia-mobile-apk` → `app-debug.apk`.
4. Envie o APK para o celular e instale (é preciso permitir "instalar apps desconhecidos").

## Opção 2 — build nesta máquina

Instale o **Android Studio** (instala JDK + SDK) e configure `ANDROID_HOME` para o caminho do SDK. Depois rode:

```bat
cd mobile
npm install
npm run build
npx cap sync android
cd android
gradlew.bat assembleDebug
```

O APK fica em `mobile\android\app\build\outputs\apk\debug\app-debug.apk`.

## Opção 3 — Android Studio manual

Abra a pasta `mobile\android` no Android Studio e use **Build → Build Bundle(s)/APK(s) → Build APK(s)**.

## Atualizar o app mobile

Depois de mudar algo em `mobile\src`:

```bat
cd mobile
npm run sync
```

Isso recompila o site e copia para o projeto Android.
