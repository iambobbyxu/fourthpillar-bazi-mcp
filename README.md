# Fourth Pillar BaZi MCP

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-iambobbyxu-fourthpillar-bazi-mcp-68af46af/badge.svg)](https://www.tensorblock.co/mcp/servers/github-iambobbyxu-fourthpillar-bazi-mcp-68af46af)

A local Model Context Protocol server for BaZi (Four Pillars), true solar time and the 24 solar terms. A language model can easily use the wrong clock or change the year at Lunar New Year. Here the year changes when the Sun reaches 315° at Li Chun. On February 4, 2027, 01:45 UTC still gives Bing-Wu and 01:47 UTC gives Ding-Wei.

Try the [free chart and AI prompt](https://fourthpillar.studio), [compare two charts](https://fourthpillar.studio/tools/bazi-compatibility) or [read about missing birth times](https://fourthpillar.studio/guides/bazi-without-birth-time).

## Claude Desktop or Cursor

Use Node.js 22.18 or newer with npm. Install the tagged release with its locked dependencies. This works with npm 12, which [disables Git dependencies by default](https://docs.npmjs.com/misc/config/). No change to your npm settings is needed.

```sh
git clone --depth 1 --branch v1.0.0 https://github.com/iambobbyxu/fourthpillar-bazi-mcp.git
cd fourthpillar-bazi-mcp
npm ci --ignore-scripts
npm test
node -p "JSON.stringify(require('node:path').resolve('server.js'))"
```

Copy the quoted path printed by the last command. Replace the quoted placeholder below with it, add the entry to your Claude Desktop configuration file or Cursor’s mcp.json, and restart your client.

```json
{
  "mcpServers": {
    "fourthpillar": {
      "command": "node",
      "args": ["ABSOLUTE_PATH_TO_SERVER_JS"]
    }
  }
}
```

Installation downloads dependencies. The stdio server runs locally without network requests or data storage. Your chat client may send inputs and outputs to its model provider.

## Tools

Call `calculate_bazi_chart` with a local Gregorian date (1930–2040), an IANA time zone, longitude in degrees east (negative west) and an optional local time.

```json
{"birthDate":"1990-06-15","birthTime":"06:00","timeZone":"America/Chicago","longitude":-97.743}
```

This returns Geng-Wu, Ren-Wu, Xin-Hai and Geng-Yin. Omit birthTime to get 3-pillar mode. Each candidate has a null hourPillar. On this date both Geng-Xu and Xin-Hai are possible days. If provisional is true, keep every candidate until better records resolve the boundary. Times in a skipped or repeated clock interval return an error. Correct the input or omit the time.

- `compare_bazi_charts` takes two such objects under keys a and b. It compares each candidate pair by stem and branch at matching positions. Indices start at zero. The hour comparison requires two known times. There is no score.
- `get_solar_term_boundary` takes {"year":2027} and returns all 24 UTC instants. Entries marked jie open a solar month.

## Conventions and limits

The server uses the host time zone database for the specified region, VSOP87D Earth coordinates via astronomia for the Sun, and the equation of time plus longitude for apparent solar time. The solar clock is a local reading without a UTC suffix. Zi starts at 23:00 and the day changes at 00:00 apparent solar time. Other conventions can give different results. Solar term instants are numerical estimates. Milliseconds in the output indicate format, not observational accuracy.

MIT license. See the [Hong Kong Observatory calendar](https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2027e.pdf) for an independent calendar reference.

## Glama MCP Directory

Listed on [Glama MCP Servers](https://glama.ai/mcp/servers/iambobbyxu/fourthpillar-bazi-mcp), where you can browse the tool schemas, inspect quality checks, or test the server online with [MCP Inspector](https://glama.ai/mcp/inspector).

[![fourthpillar-bazi-mcp MCP server](https://glama.ai/mcp/servers/iambobbyxu/fourthpillar-bazi-mcp/badges/card.svg)](https://glama.ai/mcp/servers/iambobbyxu/fourthpillar-bazi-mcp)
