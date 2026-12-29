use axum::{
    Json,
    extract::State,
    http::{StatusCode, header},
    middleware::map_response,
    response::Response,
};
use tokio::sync::watch;
use utoipa_axum::router::{UtoipaMethodRouter, UtoipaMethodRouterExt};

use crate::{ADMIN_TOKEN_HASH, AppState, token_hash};

#[derive(
    Debug, Default, Clone, PartialEq, Eq, juniper::GraphQLObject, serde::Deserialize, utoipa::ToSchema,
)]
#[serde(deny_unknown_fields)]
pub struct Channels {
    // Outline
    pub bottom_front: bool,
    pub bottom_back: bool,
    pub spikes_left: bool,
    pub spikes_mid: bool,
    pub spikes_right: bool,

    // Eyes
    pub eyes: bool,
    pub pupil_top: bool,
    pub pupil_down: bool,

    // Mouth
    pub mouth_mid: bool,
    pub mouth_top: bool,
    pub mouth_bottom: bool,

    // Limbs
    pub right_claw: bool,
    pub left_claw: bool,
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
#[serde(deny_unknown_fields)]
pub struct Keyframe {
    /// Time to hold this complete LED state, in milliseconds.
    #[schema(minimum = 1)]
    pub duration_ms: u32,
    pub channels: Channels,
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
#[serde(deny_unknown_fields)]
pub(crate) struct AnimationRequest {
    token: String,
    #[schema(min_items = 1)]
    frames: Vec<Keyframe>,
}

#[derive(Clone)]
pub struct AnimationControl {
    token_hash: Option<[u8; 20]>,
    tx: watch::Sender<Vec<Keyframe>>,
}

impl AnimationControl {
    pub fn new(token: Option<&str>, tx: watch::Sender<Vec<Keyframe>>) -> Self {
        let token_hash = token
            .filter(|token| !token.trim().is_empty())
            .map(token_hash)
            .filter(|hash| *hash != ADMIN_TOKEN_HASH);
        Self { token_hash, tx }
    }

    fn play(&self, request: AnimationRequest) -> StatusCode {
        if self.token_hash != Some(token_hash(&request.token)) {
            return StatusCode::FORBIDDEN;
        }
        if request.frames.is_empty() || request.frames.iter().any(|frame| frame.duration_ms == 0) {
            return StatusCode::UNPROCESSABLE_ENTITY;
        }
        match self.tx.send(request.frames) {
            Ok(()) => {
                metrics::counter!("crab_animation_requests_total").increment(1);
                StatusCode::OK
            }
            Err(_) => StatusCode::SERVICE_UNAVAILABLE,
        }
    }
}

#[utoipa::path(post,
    path = "/crab/animation",
    summary = "Replace the current LED animation and play the frames once",
    request_body = AnimationRequest,
    responses(
        (status = 200, description = "Animation accepted"),
        (status = 403, description = "Invalid or unconfigured animation token"),
        (status = 422, description = "Expected complete frames with positive durations"),
        (status = 503, description = "Controller unavailable"),
    ),
)]
async fn post_animation(
    State(state): State<AppState>,
    Json(request): Json<AnimationRequest>,
) -> StatusCode {
    state.animation.play(request)
}

// Kiosks can run on any origin. Only this route opts in, and every
// animation still requires the dedicated token.
pub(crate) fn routes() -> UtoipaMethodRouter<AppState> {
    utoipa_axum::routes!(post_animation)
        .map(|router| router.options(|| async {
            [
                (header::ACCESS_CONTROL_ALLOW_METHODS, "POST"),
                (header::ACCESS_CONTROL_ALLOW_HEADERS, "Content-Type"),
            ]
        }))
        .layer(map_response(|response: Response| async {
            ([(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")], response)
        }))
}
