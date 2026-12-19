# Gerar o APK pelo GitHub

O projeto roda o build no GitHub porque não precisa de Java/Android Studio na sua máquina.

## 1. Subir o código para o GitHub

Se ainda não tem repositório:

1. Crie um repositório em https://github.com/new (pode ser privado).
2. Na pasta `Fastx.IA`, rode:

```powershell
git init
git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git
git add .
git commit -m "Fastx.IA"
git branch -M main
git push -u origin main
```

> Se aparecer erro de `node_modules`, crie um `.gitignore` com `node_modules/`, `release/`, `dist/` antes do `git add`.

## 2. Rodar o build

1. No GitHub, abra o repositório.
2. Vá em **Actions**.
3. No menu da esquerda, clique em **Build APK (Fastx.IA Mobile)**.
4. Clique em **Run workflow** → **Run workflow**.

O workflow instala Node e Java, roda `npm run build`, sincroniza o Capacitor e gera o APK.

## 3. Baixar o APK

1. Quando o job terminar (marca verde), entre nele.
2. Em **Artifacts**, baixe **Fastx.IA-APK** (é um ZIP).
3. Extraia o ZIP: o arquivo `app-debug.apk` está em `mobile/android/app/build/outputs/apk/debug/`.
4. Envie esse APK para o celular e instale (precisa habilitar "Instalar apps desconhecidas").

## Atenção: se você subiu pela pasta `upload-github`

Se arrastou a pasta **`upload-github`** inteira, o código ficou em `upload-github/mobile` e o workflow **não aparece** na aba Actions — o GitHub só lê `.github/workflows/` na raiz do repositório.

Nesse caso, na raiz do repo clique em **Add file → Create new file**, digite exatamente:

```
.github/workflows/build-apk.yml
```

Abra o arquivo local `C:\Users\nome\Documents\Fastx.IA\.github\workflows\build-apk.yml`, copie o conteúdo, cole no site e faça o commit. O workflow atualizado encontra o mobile tanto em `mobile/` quanto em `upload-github/mobile/`.

Depois de commitar, vá em **Actions** → **Build APK (Fastx.IA Mobile)** → **Run workflow**. Se aparecer um aviso pedindo para habilitar os workflows, clique em **I understand my workflows, go ahead and enable them**.

## Observações

- É um APK **debug**, instalável sem chave de assinatura.
- O build também dispara automaticamente em todo push que mexer em `mobile/**`.
- A versão do APK acompanha a versão do `mobile/package.json`.
