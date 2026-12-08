name of the file to be api-testing-instructions.md

description: "Use when writing API tests"
applyTo: "tests/ **** / *. spec .* , ** / *. test .* "

To include
. API base URL: http://localhost:5135/api/tasks. All endpoints with expected
status codes GET all (200) . GET by id (200/404) POST (201/400) - PUT
(200/400/404) PATCH /complete (200/404) - DELETE (204/404) Boundary values:
Title 1-200 chars
Error response shape: { "message": " ... " }