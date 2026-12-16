p = "src/lib/systems/verdict.ts"
s = open(p).read()

old = '''  const startsIn = window ? new Date(`${window.from}T00:00:00Z`).getTime() - Date.now() : 0;
  const opensLater = Boolean(window) && startsIn > 365 * DAY_MS;
  const farOff = Boolean(window) && startsIn > 3 * 365 * DAY_MS;
  const qualifier = opensLater
    ? `${pill.qualifier}, and the next opening is not before ${plainDate(window!.from)}`
    : pill.qualifier;'''

new = '''  const startsIn = window ? new Date(`${window.from}T00:00:00Z`).getTime() - Date.now() : 0;
  const opensLater = Boolean(window) && startsIn > 365 * DAY_MS;
  const farOff = Boolean(window) && startsIn > 3 * 365 * DAY_MS;
  // A lean yes whose only opening is years away is a wait, and the pill has to say so
  // rather than leave the reader to find the date two lines down. The pill carries the
  // wait; the timing bullet carries the date, so the two never repeat each other.
  const delayed = input.lean === "supportive" && opensLater;
  const pillText = input.decision?.pill ?? (delayed ? "LEAN YES, BUT NOT YET" : pill.pill);
  const qualifier =
    input.decision?.qualifier ??
    (delayed ? "the conditions are with you, but not in the near term" : pill.qualifier);'''

assert old in s
s = s.replace(old, new)

s = s.replace('''    pill: input.decision?.pill ?? pill.pill,''', '''    pill: pillText,''')
open(p, "w").write(s)
print("ok")
