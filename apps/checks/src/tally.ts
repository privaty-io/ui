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

  /** Says the sum, and sets the exit code of the process. */
  end(): void {
    console.log(
      this.failed === 0 ? `all ${String(this.passed)} ok` : `${String(this.failed)} failed`,
    );
    process.exitCode = this.failed === 0 ? 0 : 1;
  }
}
