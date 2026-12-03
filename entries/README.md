# Saved entries

Workouts you send from the tracker page land here, one file per send:

```
entries/<date>-issue-<number>.json
```

Each file looks like this:

```json
{
  "receivedAt": "2026-12-03T18:00:00.000Z",
  "source": "issue #12",
  "entries": [
    {
      "id": "…", "date": "2026-12-03", "type": "Strength", "exercise": "Bench press",
      "sets": 3, "reps": 8, "weight": 135, "weightUnit": "lb",
      "distance": null, "distanceUnit": null, "durationMin": 40, "effort": 7,
      "notes": "", "createdAt": "2026-12-03T17:55:00.000Z"
    }
  ]
}
```

The field names stay the same everywhere, so these files can be copied into Airtable later
with one row per workout.
