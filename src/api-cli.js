#!/usr/bin/env node
import { createApp } from './api.js';

const port = Number(process.env.PORT || 3333);
const app = createApp();

app.listen(port, () => {
  console.log(`Prompt Registry JSON API listening on http://localhost:${port}`);
});
