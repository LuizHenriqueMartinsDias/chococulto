# 🍫 Chococulto

Sorteio de **amigo oculto de chocolate** que roda inteiro no navegador e fica hospedado no GitHub Pages.

## Como usar

1. Abra o site, coloque o nome do evento, a data da troca e o valor sugerido (opcionais).
2. Escreva os participantes, um por linha.
3. Se quiser, adicione restrições (pares que não podem se tirar, ex.: `Ana - Bruno`).
4. Clique em **Sortear** e mande para cada pessoa **o link dela** (botão de copiar ou WhatsApp).
5. Cada pessoa abre o próprio link, desembrulha o chocolate 🍫 e descobre quem tirou.

## Como funciona

- O sorteio forma uma **roda única** (A → B → C → … → A): ninguém tira a si mesmo e ninguém fica em "troca de par".
- O resultado de cada pessoa vai **dentro do próprio link** (depois do `#`), embaralhado. Não existe servidor nem banco de dados: nenhum nome sai do navegador.
- A tela de quem organiza não mostra quem tirou quem, então a pessoa organizadora também pode participar.
- O sorteio fica salvo no `localStorage` do navegador para dar para voltar e terminar de mandar os links.

> O embaralhamento serve para evitar spoiler, não é criptografia forte: alguém com conhecimento técnico conseguiria decodificar um link. Para um amigo oculto entre amigos, é o suficiente.

## Rodar localmente

É só HTML, CSS e JS puros. Abra o `index.html` no navegador ou rode:

```bash
python3 -m http.server 8000
```

e acesse <http://localhost:8000>.
