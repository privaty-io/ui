/** Counts what a check found, says each finding as it comes, and gives the exit code. */
export class Tally {
  failed = 0;
  passed = 0;
  /** Every finding, in a line each. */
  readonly said: string[] = [];

  check(what: string, ok: boolean, detail?: unknown): void {
    if (ok) this.passed += 1;
    else this.failed += 1;
    const line = `${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ` (${JSON.stringify(detail)})`}`;
    this.said.push(line);
    console.log(line);
  }

  /** Something the check saw that is worth saying and is no failure. */
  note(what: string, detail?: unknown): void {
    const line = `note ${what}${detail === undefined ? "" : ` (${JSON.stringify(detail)})`}`;
    this.said.push(line);
    console.log(line);
  }

  /** Says what failed once more, where the end of a log is all that is read, and the sum. */
  end(): void {
    for (const line of this.said) if (line.startsWith("FAIL")) console.log(line);
    console.log(
      this.failed === 0 ? `all ${String(this.passed)} ok` : `${String(this.failed)} failed`,
    );
    process.exitCode = this.failed === 0 ? 0 : 1;
  }
}
