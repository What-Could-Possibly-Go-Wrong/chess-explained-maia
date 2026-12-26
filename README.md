# Maia-Zusatz für Chess ExplAIned

Ein eigenständiges Programm, das [Maia-3](https://github.com/CSSLab/maia3) als Schach-Engine bereitstellt. Maia sagt voraus, welche Züge Menschen einer bestimmten Spielstärke wählen.

Es spricht [UCI](https://en.wikipedia.org/wiki/Universal_Chess_Interface) über Standardeingabe und Standardausgabe und lässt sich mit jedem Programm benutzen, das diese Befehle schreibt.

```
node dist/maia.mjs
setoption name UCI_Elo value 1200
position startpos
go
```

Nach `go` kommt je legalem Zug eine Zeile `info string policy <Zug> <Anteil>` und zum Schluss `bestmove <häufigster Zug>`.

Selbst bauen: `npm ci && npm run build && npm test` (Node 22 oder neuer).

*English: a stand-alone UCI engine wrapping Maia-3. After `go` it prints the probability of every legal move.*

## Lizenz

AGPL-3.0-or-later, siehe [LICENSE](LICENSE). Fremde Bestandteile stehen in [THIRD-PARTY.md](THIRD-PARTY.md). Dieses Projekt steht in keiner Verbindung zum CSSLab.
