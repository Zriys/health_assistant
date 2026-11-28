# 用哪个模型，就把这里改成对应的 key（见下方 PROFILES）
ACTIVE_MODEL = "deepseek"
# ACTIVE_MODEL = "kimi-k3"

# 各模型/服务的配置档案
PROFILES = {
    # ---------- DeepSeek ----------
    "deepseek": {
        "url": "https://api.deepseek.com/v1/chat/completions",
        "env_key": "DEEPSEEK_API_KEY",     # 从 .env 读取的变量名
        "model": "deepseek-chat",
        "payload_extra": {
            "temperature": 0.7,
            "max_tokens": 800,
        },
    },

    # ---------- kimi-k3 ----------
    "kimi-k3": {
        "url": "https://api.omnirouter.dpdns.org/v1/chat/completions",
        "env_key": "KIMI_API_KEY",
        "model": "kimi-k3",
        "payload_extra": {
            "temperature": 1,
            "max_tokens": 800,
        },
    }
}

def get_config():
    """返回当前激活模型的完整配置。"""
    if ACTIVE_MODEL not in PROFILES:
        raise ValueError(f"未知的模型配置: {ACTIVE_MODEL}，请在 PROFILES 中定义")
    return PROFILES[ACTIVE_MODEL]