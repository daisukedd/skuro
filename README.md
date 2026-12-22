# Skuro

Extensão "Hello World" para o Chrome (Manifest V3), baseada no
[tutorial oficial](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world),
com TypeScript, Vite, ESLint, Prettier e Vitest.

## Começando

Requer Node.js 24.15+ (LTS) ou 26+.

```bash
npm install
npm run build
```

No Chrome:

1. Abra `chrome://extensions` e ative o **Modo do desenvolvedor**.
2. Clique em **Carregar sem compactação** e selecione a pasta `dist/`.
3. Fixe a extensão pelo ícone de quebra-cabeça e clique nela para abrir o popup.

Durante o desenvolvimento, use `npm run dev` para recompilar a cada alteração. Mudanças no popup
aparecem ao reabri-lo; mudanças no manifest exigem reiniciar o comando e recarregar a extensão.

## Comandos

| Comando           | Descrição                                            |
| ----------------- | ---------------------------------------------------- |
| `npm run dev`     | Build contínuo em `dist/`, com sourcemaps            |
| `npm run build`   | Build de produção em `dist/`                         |
| `npm run check`   | Formatação, lint, tipos, testes e build (igual à CI) |
| `npm run format`  | Formata o código                                     |
| `npm run release` | Atualiza versão e changelog, cria commit e tag       |
| `npm run package` | Gera `releases/skuro-<versão>.zip` para a Web Store  |

## Estrutura

```text
src/manifest.ts   Definição do manifest.json
src/version.ts    Conversão de SemVer para o formato do Chrome
src/popup/        Interface do popup
public/           Arquivos copiados sem alteração (ícones)
tests/            Testes
scripts/          Empacotamento
```

## Versionamento

O projeto segue [SemVer](https://semver.org/lang/pt-BR/) e
[Conventional Commits](https://www.conventionalcommits.org/pt-br/), validados no commit.
O `package.json` é a única fonte da versão: o manifest é gerado a partir dele.

| Commit                         | A partir de 1.0.0 | Em 0.x |
| ------------------------------ | ----------------- | ------ |
| `fix: ...`                     | PATCH             | PATCH  |
| `feat: ...`                    | MINOR             | PATCH  |
| `feat!: ...`/`BREAKING CHANGE` | MAJOR             | MINOR  |

```bash
npm run release -- --first-release    # primeira release: mantém 0.1.0
npm run release                       # próximas: calcula pelos commits
npm run release -- --release-as 1.0.0 # define a versão manualmente
npm run release -- --prerelease beta  # ex.: 1.1.0-beta.0
git push --follow-tags
```

O Chrome só aceita números em `version`. Por isso, `1.1.0-beta.0` vira `version: "1.1.0"` e
`version_name: "1.1.0-beta.0"`. Como a Web Store exige uma `version` maior a cada envio, não publique
uma pré-release no mesmo item da versão final: use-a para testes locais ou em um item separado.
