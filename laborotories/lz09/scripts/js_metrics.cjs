// Dashboard-тағы JS метрика қозғалтқышын Node.js-те іске қосып, нәтижені JSON түрінде шығарады.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const LabMetrics = require(path.join(root, "dashboard", "js", "metrics.js"));
const project = JSON.parse(fs.readFileSync(path.join(root, "data", "project.json"), "utf8"));
const tasks = JSON.parse(fs.readFileSync(path.join(root, "data", "tasks.json"), "utf8")).tasks;

process.stdout.write(JSON.stringify(LabMetrics.computeAll(project, tasks)));
