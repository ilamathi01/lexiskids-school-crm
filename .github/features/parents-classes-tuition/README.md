# Parents Classes Tuition

This feature has independent frontend and backend folders:
- `frontend/source-files.txt` - verified frontend source file inventory
- `frontend/run-tests.sh` - frontend feature validation entry point
- `backend/source-files.txt` - verified backend source file inventory
- `backend/run-tests.sh` - backend feature validation entry point
- `tests/` - manifests of existing automated tests

The active GitHub Actions workflow is `.github/workflows/feature-parents-classes-tuition.yml`.

Note: the feature workflow validates source ownership and runs only test files already present and mapped. It does not pretend missing feature-level tests exist. The project-wide CI workflow runs the complete existing test suite.
