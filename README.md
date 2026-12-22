# Skuro

Extensão do Chrome (Manifest V3) que aplica modo escuro a qualquer site, preservando as cores de
destaque, as imagens e o layout das páginas.

- Recalcula cada cor da página, em vez de inverter tudo com um filtro.
- Mantém intactos os sites que já são escuros e acompanha o botão de tema do próprio site.
- **Aura:** cada site ganha um escuro próprio, gerado a partir da cor da sua marca, com contraste de
  leitura AAA entre o texto e o fundo do tema.
- **Paper:** o site inteiro em tons de cinza, como papel eletrônico, na versão escura ou clara.
- **Tom:** oito cores fixas (Neutro, Preto, Suave, Quente, Noite, Floresta, Nord e Dracula).
- **Presets por site:** salve o modo e os ajustes de um site sem afetar os demais.
- Liga e desliga por site, com ajuste de brilho, contraste, sépia e tons de cinza.
- Interface em inglês, português do Brasil e espanhol, conforme o idioma do navegador.
- Atalho `Alt+Shift+K` para ligar ou desligar (configurável em `chrome://extensions/shortcuts`).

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

Durante o desenvolvimento, use `npm run dev` para recompilar a cada alteração. Depois,
recarregue a extensão em `chrome://extensions`. Mudanças no manifest exigem reiniciar o comando.

## Comandos

| Comando            | Descrição                                                     |
| ------------------ | ------------------------------------------------------------- |
| `npm run dev`      | Build contínuo em `dist/`, com sourcemaps                     |
| `npm run build`    | Build de produção em `dist/`                                  |
| `npm run check`    | Formatação, lint, tipos, testes e build (igual à CI)          |
| `npm run test:e2e` | Testes no Chromium (antes: `npx playwright install chromium`) |
| `npm run format`   | Formata o código                                              |
| `npm run release`  | Atualiza versão e changelog, cria commit e tag                |
| `npm run package`  | Gera `releases/skuro-<versão>.zip` para a Web Store           |

## Como funciona

O cálculo das cores é feito pelo [Dark Reader](https://github.com/darkreader/darkreader) (MIT), usado
como biblioteca. O Skuro cuida da integração com o navegador:

```text
src/content/      Aplica o tema e detecta páginas que já são escuras
src/page/         Avisa o motor sobre estilos criados por JavaScript (roda no contexto da página)
src/background/   Busca CSS e imagens de outras origens; instala as correções por site
src/popup/        Interface da extensão (React, Tailwind CSS e shadcn/ui)
src/shared/       Preferências, temas, padrões de URL e correções por site
public/_locales/  Traduções
assets/           Ícone em SVG
src/manifest.ts   Definição do manifest.json
build/            Plugins do Vite: content scripts e adaptações do motor
vendor/           Correções por site mantidas pelo projeto Dark Reader
tests/            Testes unitários e, em tests/e2e/, testes no Chromium
```

O pacote `darkreader` tem versão exata, pois `build/engine.ts` altera trechos dele. Se um trecho mudar
em uma atualização, o build falha com uma mensagem indicando o que revisar.

### Aura

A cor vem da tag `theme-color` ou, na falta dela, da cor dominante do ícone. Só o matiz e parte da
saturação são usados: as luminosidades são fixas em OKLCH, o que garante o contraste para qualquer
marca. Sites sem cor marcante recebem o tom neutro. A cor detectada fica no `localStorage` do próprio
site, para que a extensão não mantenha uma lista de sites visitados.

### Tarefas comuns

- **Novo tom:** adicione as cores em `src/shared/themes.ts` e o nome (`tone_<id>`) em cada idioma.
- **Novo idioma:** copie `public/_locales/en` para a pasta do novo código e traduza as mensagens.
- **Novo componente shadcn/ui:** `npx shadcn@latest add <componente>`.
- **Ícone:** edite os SVGs em `assets/` e rode `npm run icons`.

### Permissões

- **Ler e alterar dados em todos os sites:** aplicar o tema e ler folhas de estilo de CDNs.
- **`storage`:** guardar as preferências, somente neste navegador.
- **`favicon`:** ler o ícone do site, de onde sai a cor da Aura.
- **`scripting`:** aplicar o tema às abas já abertas quando a extensão é instalada.

Nenhum dado é coletado ou enviado. Recursos de outras origens são buscados sem cookies.

### Limitações

- Extensões não rodam em `chrome://`, na Chrome Web Store nem no leitor de PDF.
- Texto sobre imagens claras pode perder contraste. Nesses casos, desligue o tema no site pelo popup.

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
