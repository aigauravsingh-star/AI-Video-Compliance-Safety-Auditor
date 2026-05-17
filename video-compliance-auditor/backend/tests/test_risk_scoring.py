from app.agents.inspection_agent import InspectionAgent


def test_risk_score_deductions():
    agent = InspectionAgent(video_service=None)
    score = agent._risk_score([{"severity": "critical"}, {"severity": "high"}, {"severity": "medium"}])
    assert score == 65


def test_risk_score_floor():
    agent = InspectionAgent(video_service=None)
    score = agent._risk_score([{"severity": "critical"} for _ in range(10)])
    assert score == 0

