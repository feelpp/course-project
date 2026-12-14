# Course Project · Master CSMI

[Course website](https://feelpp.github.io/course-project/) · [M1](https://feelpp.github.io/course-project/course-project/m1/index.html) · [M2](https://feelpp.github.io/course-project/course-project/m2/index.html)

- **M1** covers scientific software development and the individual finite element project in C++ or Python.
- **M2** covers HPC, reproducible simulation and the thermal-fin MLOps project.

## Build and preview

Use Node.js 22, npm, Git and Python 3 with venv and pip. From the repository root, run

```sh
npm ci
npm run antora
npm run check:search
npm start -- -p 8010 -c-1
```

Open [the local site](http://127.0.0.1:8010/). The build generates the notebook archive and Pagefind index in `public/`. Edit the sources under `docs/course` or `docs/csmi`. See the [maintenance guide](docs/maintenance/README.adoc) for navigation, search checks and teaching preparation.
