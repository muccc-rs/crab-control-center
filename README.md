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

The kiosk app lives in `pet/`. Without a controller, petting the silhouette
shows a direction arrow for half a second.

To play LED animations, set `CRAB_ANIMATION_TOKEN` on the controller to a
dedicated kiosk token. The `/crab/animation` endpoint accepts requests from
any browser origin and checks the token on each POST.

Open the kiosk with the controller address and URL-encoded token, for example
`http://localhost:5173/?controller=http://localhost:8080&token=example`.
Append `&debug` to see arrows while playing animations. Treat the full kiosk
URL as private because the token can appear in browser history and server logs.

Set the chance of a special reaction per pet with `&r_freq=1/20` (the default).
The kiosk picks between the Tokio question and a Cargo build progress line.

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
