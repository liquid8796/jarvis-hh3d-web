export const MINER_WORKFLOW_FILE = "qrl-source-checks.yml";
export const isMinerPurpose = value => value === "miner" || value === "adViewer";

/** Software checks only: this workflow never downloads or launches XMRig. */
export function renderMinerCheckWorkflow() {
  return [
    "# jarvis-qrl-source-checks-v1",
    "name: QRL source checks",
    "on:",
    "  workflow_dispatch:",
    "  push:",
    "    paths:",
    "      - qrl-miner/**",
    "permissions:",
    "  contents: read",
    "concurrency:",
    "  group: qrl-source-checks",
    "  cancel-in-progress: false",
    "jobs:",
    "  checks:",
    "    runs-on: ubuntu-latest",
    "    timeout-minutes: 5",
    "    steps:",
    "      - uses: actions/checkout@v4",
    "      - uses: actions/setup-node@v4",
    "        with:",
    "          node-version: 24",
    "      - name: Check source syntax",
    "        run: node --check qrl-miner/miner.mjs",
    "      - name: Test miner configuration and runtime boundaries",
    "        run: node --test qrl-miner/qrlMinerRuntime.test.mjs",
    "",
  ].join("\n");
}

export function matchesMinerCheckWorkflow(value) {
  return typeof value === "string"
    && value.replace(/\r\n/g, "\n").trimEnd() === renderMinerCheckWorkflow().trimEnd();
}
