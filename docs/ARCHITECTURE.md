# AGF architecture
Core must not import games or UI. Games register actions with parse, check and execute callbacks. Context contains world and agentId; game modules validate agent existence. Parse and check must be side-effect free. Execution is synchronous; no automatic rollback, timing, cancellation or concurrency guarantees yet. Results use ok/value or ok/code/message.
Initial implementation uses dependency-free JavaScript and Node's test runner to reduce setup friction; TypeScript migration remains open.
Next: sequence definitions, parameter binding, deterministic scheduler, conditions, agents, reservations, delegation, events, editor and persistence.
Run tests with npm test (Node 20+).
