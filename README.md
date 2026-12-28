`crab-control-center`
=====================
More info to follow soon™

## Local Demo
Run with `FAKE_CRAB=true` in your environment to ignore actual communication
with the crab and just display the demo visuals:

```bash
FAKE_CRAB=true cargo run --features visuals
```

## Kiosk

The kiosk app lives in `pet/`. Set `CRAB_ANIMATION_TOKEN` in the controller
environment to a dedicated token for the kiosk.

## License
Licensed under either of

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE) or
  <http://www.apache.org/licenses/LICENSE-2.0>)
- MIT license ([LICENSE-MIT](LICENSE-MIT) or
  <http://opensource.org/licenses/MIT>)

at your option.

### Contribution
Unless you explicitly state otherwise, any contribution intentionally submitted
for inclusion in the work by you, as defined in the Apache-2.0 license, shall
be dual licensed as above, without any additional terms or conditions.
