# Engineering Standards

## General principles

- Prioritize correctness, maintainability, usability, and simplicity.
- Every feature must serve a practical purpose.
- Prefer straightforward implementations over unnecessary complexity.
- Understand existing code before making changes.
- Do not modify unrelated files.

## Code quality

- Use meaningful variable, function, and class names.
- Follow established language conventions.
- Separate responsibilities logically.
- Avoid duplicated logic.
- Remove unused imports, dead code, and unnecessary dependencies.
- Write comments only when they explain non-obvious decisions.
- Handle errors explicitly.
- Avoid placeholder functionality.

## Frontend standards

- Establish a consistent visual identity.
- Prioritize typography, hierarchy, spacing, and accessibility.
- Use semantic HTML.
- Ensure responsive layouts.
- Support keyboard navigation.
- Provide visible focus indicators.
- Avoid unnecessary gradients, animations, decorative elements, and repetitive card layouts.
- Verify the interface visually using browser tools when available.

## Security

- Validate untrusted input.
- Avoid unsafe rendering.
- Never expose credentials, tokens, or private information.
- Do not hardcode secrets.
- Follow least-privilege principles.
- Document relevant security considerations.

## Testing

- Test core functionality.
- Cover meaningful edge cases.
- Run relevant checks after implementation.
- Fix regressions.
- Never claim that unperformed tests passed.

## Documentation

Every project must contain appropriate documentation covering:

- Purpose.
- Features.
- Installation.
- Usage.
- Architecture.
- Testing.
- Limitations.
- Contribution instructions where relevant.

Keep documentation consistent with actual functionality.



Do not invent results, statistics, users, experience, or completed work.

## Git practices

- Keep changes focused.
- Use descriptive commit messages.
- Do not fabricate commit history.
- Do not commit secrets, local environment files, or generated temporary files.
- Do not push or publish changes without explicit authorization.

## Professional presentation

- Use clear, natural, professional English.
- Avoid generic promotional language.
- Do not exaggerate capabilities.
- Do not include unnecessary development-process references in published documentation or branding.
- Respect applicable licenses, attribution requirements, and contribution policies.

## Definition of done

A task is complete when:

1. The functionality works as intended.
2. Relevant tests have been executed.
3. Errors and edge cases are handled.
4. Documentation reflects the implementation.
5. The code is readable and maintainable.
6. Known limitations are clearly communicated.
7. The implementation has been reviewed for unnecessary complexity.