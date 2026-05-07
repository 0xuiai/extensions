1. add this new features to my this existing project.
```txt
https://chorcha.net/*
```

2. Fetches exam JSON from:

```txt
https://mujib.chorcha.net/exam/Thy0e_7th_?teacher=null
```

3. Uses browser cookies automatically (`credentials: "include"`)

4. Extracts:

- `q._id`
- `q.answer`

from:

```json
data.exam.questions[]
```

5. Generates clean serial JSON like:

```json
[
  { "1": "C" },
  { "2": "B" },
  { "3": "A" }
]
```