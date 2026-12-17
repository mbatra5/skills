# Component explorer adapter (optional)

Use only when the target is a component explorer. The scan supports Storybook directly; other explorers (Ladle, Histoire, Styleguidist) work through plain `url` or `urlTemplate` targets.

## Storybook target

Convert the docs URL to the isolated iframe URL the scan opens:

```
{base}/index.html?path=/story/forms-signupform--default
->
{base}/iframe.html?id=forms-signupform--default&viewMode=story
```

In the scan config, replace `url` with:

```json
"adapter": "storybook",
"storybook": { "baseUrl": "{base}", "storyId": "forms-signupform--default" }
```

Variation `params` become story args. The sweep then also reads `{base}/index.json` and checks the contract below, reporting each gap as an observation.

## Contract

A story set that lets the scan reach every situation. Each missing item is a **Target unreachable** finding.

| Requirement | Why |
|-------------|-----|
| A maximum-content story (all optional props filled) | URL args can remove content but cannot add it |
| Every testable prop exposed as a control | Hidden props cannot be varied by URL |
| A scrolling story (if the component reacts to scroll) | Needed to measure motion |
| A container or modal story (if it can sit in a scrolling container) | Needed to check scroll-parent behaviour |
| One story with a fixed default viewport | Stops screenshot drift |

Play functions are welcome but do not replace the scan.

Override the sibling-story name patterns with `storybook.contract`, for example `{ "maxContent": "max|default", "container": "modal|container" }`.

## URL args

| Effect | Syntax |
|--------|--------|
| Remove an optional prop | `prop:!undefined` |
| Boolean | `prop:!true`, `prop:!false` |
| String | `prop:value` (no spaces or special characters) |
| Number | `prop:70` |
| Null | `prop:!null` |

Several args: `&args=prop1:val1;prop2:val2`. Object and array props cannot be set by URL, and the control must be enabled for the arg to apply.

## Raising a gap

```
Target unreachable: no container story to verify scroll-parent behaviour.
  -> Ask the developer to add a story rendering {Component} inside a scrolling modal body.
```
