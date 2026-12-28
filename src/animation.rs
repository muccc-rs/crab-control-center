use std::time::{Duration, Instant};

use crab_httpapi::animation::{Channels, Keyframe};
use tokio::sync::watch;

pub struct Player {
    rx: watch::Receiver<Vec<Keyframe>>,
    index: usize,
    frame_start: Instant,
}

impl Player {
    pub fn new(rx: watch::Receiver<Vec<Keyframe>>) -> Self {
        Self {
            rx,
            index: 0,
            frame_start: Instant::now(),
        }
    }

    pub fn channels(&mut self, now: Instant) -> Option<Channels> {
        // A watch channel keeps only the latest request between controller cycles.
        let frames = self.rx.borrow_and_update();
        if frames.has_changed() {
            self.index = 0;
            self.frame_start = now;
        }

        // Advance on the original timeline, even if a cycle spans several frames.
        while let Some(frame) = frames.get(self.index) {
            let duration = Duration::from_millis(frame.duration_ms.into());
            if now.duration_since(self.frame_start) < duration {
                return Some(frame.channels.clone());
            }
            self.index += 1;
            self.frame_start += duration;
        }
        None
    }
}
