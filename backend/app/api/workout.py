from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from starlette.concurrency import run_in_threadpool

from ai_engine.features.session_metrics import SessionMetrics
from backend.app.services.camera_analysis import CameraAnalysis
from database.database import SessionLocal
from database.models.session import Session

router = APIRouter()


def save_workout(summary):
    with SessionLocal.begin() as db:
        row = Session(**summary)
        db.add(row)
        db.flush()
        return row.id


@router.websocket("/workout/{exercise_id}")
async def workout(socket: WebSocket, exercise_id: str):
    exercise = {"squat": "SQUAT", "bicep-curl": "BICEP CURL"}.get(exercise_id)
    origin = socket.headers.get("origin")
    if not exercise or origin not in (
        None,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://ai-powered-home-therapy.vercel.app",
    ):
        await socket.close(code=1008)
        return

    await socket.accept()
    analyzer = None
    try:
        analyzer = await run_in_threadpool(CameraAnalysis, exercise)
        metrics = SessionMetrics(exercise)
        await socket.send_json({"type": "ready"})
        while True:
            message = await socket.receive()
            if message["type"] == "websocket.disconnect":
                break
            if message.get("text") == "finish":
                summary = metrics.summary()
                session_id = await run_in_threadpool(save_workout, summary)
                await socket.send_json({"type": "saved", "id": session_id, **summary})
                await socket.close()
                break
            frame = message.get("bytes")
            if not frame or len(frame) > 512_000:
                await socket.close(code=1003)
                break
            result = await run_in_threadpool(analyzer.process, frame)
            if result["reps"] > metrics.total_reps:
                metrics.update(result["reps"], result["score"], result["feedback"])
            await socket.send_json({"type": "metrics", **result})
    except WebSocketDisconnect:
        pass
    finally:
        if analyzer:
            await run_in_threadpool(analyzer.close)

