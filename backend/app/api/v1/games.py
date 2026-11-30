from datetime import datetime
from typing import List, Optional, Dict
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ...db.session import get_db
from ...db.models import GameSessionEntity, UserEntity, UserWordProgressEntity
from ...models.game_session import (
    GameRecordRequest,
    GameSessionResponse,
    LeaderboardItemResponse,
    UserStatsResponse,
    WordProgressBatchRequest,
    WordProgressResponse,
)
from ...core.deps import get_current_user_optional, get_current_user

router = APIRouter()

@router.post("/games/record", response_model=GameSessionResponse)
async def record_game_session(
    payload: GameRecordRequest,
    current_user: Optional[UserEntity] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """Ghi nhận kết quả một ván chơi game (Bắn gà, Magic touch, Quiz, Granny 3D, Flashcard)"""
    new_session = GameSessionEntity(
        user_id=current_user.id if current_user else None,
        package_id=(payload.package_id or "default")[:128],
        game_mode=(payload.game_mode or "chicken-shooter")[:50],
        score=payload.score,
        streak=payload.streak,
        max_streak=payload.max_streak,
        accuracy=payload.accuracy,
        words_defeated=payload.words_defeated,
        played_at=datetime.utcnow()
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return GameSessionResponse.model_validate(new_session)

@router.get("/games/leaderboard", response_model=List[LeaderboardItemResponse])
async def get_leaderboard(
    game_mode: Optional[str] = Query(None, description="Lọc theo chế độ game hoặc để trống lấy tất cả"),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """Bảng vàng vinh danh Top người chơi có điểm số cao nhất"""
    query = db.query(GameSessionEntity, UserEntity).join(
        UserEntity, GameSessionEntity.user_id == UserEntity.id
    )

    if game_mode:
        query = query.filter(GameSessionEntity.game_mode == game_mode)

    records = query.order_by(desc(GameSessionEntity.score)).limit(limit).all()

    leaderboard = []
    for rank, (session, user) in enumerate(records, start=1):
        leaderboard.append(
            LeaderboardItemResponse(
                rank=rank,
                username=user.username,
                full_name=user.full_name or user.username,
                avatar=user.avatar,
                score=session.score,
                accuracy=session.accuracy,
                game_mode=session.game_mode,
                played_at=session.played_at
            )
        )

    return leaderboard

@router.get("/games/my-history", response_model=List[GameSessionResponse])
async def get_my_game_history(
    current_user: UserEntity = Depends(get_current_user),
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """Xem lịch sử các trận đấu cá nhân của người dùng đã đăng nhập"""
    sessions = db.query(GameSessionEntity).filter(
        GameSessionEntity.user_id == current_user.id
    ).order_by(desc(GameSessionEntity.played_at)).limit(limit).all()

    return [GameSessionResponse.model_validate(s) for s in sessions]

@router.get("/games/my-stats", response_model=UserStatsResponse)
async def get_my_stats(
    current_user: UserEntity = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Thống kê tổng quan trải nghiệm học tập của người dùng hiện tại"""
    sessions = db.query(GameSessionEntity).filter(
        GameSessionEntity.user_id == current_user.id
    ).order_by(desc(GameSessionEntity.played_at)).all()

    total_games = len(sessions)
    total_score = sum(s.score for s in sessions)
    best_score = max((s.score for s in sessions), default=0)
    avg_accuracy = round(sum(s.accuracy for s in sessions) / total_games, 1) if total_games > 0 else 0.0
    total_words_defeated = sum(s.words_defeated for s in sessions)

    by_mode: Dict[str, int] = {}
    for s in sessions:
        by_mode[s.game_mode] = by_mode.get(s.game_mode, 0) + 1

    mastered_words_count = db.query(UserWordProgressEntity).filter(
        UserWordProgressEntity.user_id == current_user.id,
        UserWordProgressEntity.mastery_level >= 3
    ).count()

    return UserStatsResponse(
        total_games=total_games,
        total_score=total_score,
        best_score=best_score,
        avg_accuracy=avg_accuracy,
        total_words_defeated=total_words_defeated,
        mastered_words_count=mastered_words_count,
        by_mode=by_mode,
        recent_sessions=[GameSessionResponse.model_validate(s) for s in sessions[:30]],
    )

@router.get("/games/word-progress", response_model=List[WordProgressResponse])
async def get_word_progress(
    current_user: UserEntity = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Lấy danh sách mức độ ghi nhớ từng từ vựng của người dùng"""
    records = db.query(UserWordProgressEntity).filter(
        UserWordProgressEntity.user_id == current_user.id
    ).order_by(desc(UserWordProgressEntity.last_reviewed_at)).all()
    return [WordProgressResponse.model_validate(r) for r in records]

@router.post("/games/word-progress", response_model=List[WordProgressResponse])
async def upsert_word_progress(
    payload: WordProgressBatchRequest,
    current_user: UserEntity = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cập nhật tiến độ ghi nhớ từ vựng (Spaced Repetition) theo từng lượt ôn tập"""
    updated_records = []
    now = datetime.utcnow()

    for item in payload.items:
        vid = (item.vocab_id or "").strip()[:190]
        if not vid:
            continue
        rec = db.query(UserWordProgressEntity).filter(
            UserWordProgressEntity.user_id == current_user.id,
            UserWordProgressEntity.vocab_id == vid
        ).first()

        if not rec:
            rec = UserWordProgressEntity(
                user_id=current_user.id,
                vocab_id=vid,
                mastery_level=3 if item.is_correct else 1,
                correct_count=1 if item.is_correct else 0,
                wrong_count=0 if item.is_correct else 1,
                last_reviewed_at=now
            )
            db.add(rec)
        else:
            if item.is_correct:
                rec.correct_count += 1
                rec.mastery_level = min(5, rec.mastery_level + 1)
            else:
                rec.wrong_count += 1
                rec.mastery_level = max(0, rec.mastery_level - 1)
            rec.last_reviewed_at = now
        updated_records.append(rec)

    db.commit()
    for rec in updated_records:
        db.refresh(rec)
    return [WordProgressResponse.model_validate(r) for r in updated_records]
