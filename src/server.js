const { createStore } = require("./store");
const { createApp } = require("./app");

const PORT = Number.parseInt(process.env.PORT || "3000", 10);
const store = createStore();
const app = createApp(store);

app.listen(PORT, () => {
  console.log(`Inventory API listening on http://localhost:${PORT}`);
});
