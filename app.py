from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import requests
import os
import json
import uuid
import re
from pathlib import Path
from dotenv import load_dotenv
from datetime import datetime
from ai_config import get_config

load_dotenv()

app = Flask(__name__)
CORS(app)


AI_CONFIG = get_config()
AI_KEY = os.getenv(AI_CONFIG["env_key"]) if AI_CONFIG.get("env_key") else None
print(f"[AI配置] 当前模型配置: {AI_CONFIG['model']}  |  接口: {AI_CONFIG['url']}")


DATA_DIR = Path(__file__).parent / "data"
DATA_FILE = DATA_DIR / "conversations.json"
USERS_FILE = DATA_DIR / "users.json"
SESSIONS_FILE = DATA_DIR / "sessions.json"

WELCOME_MESSAGE = (
    "🌿 你好，我是智膳助手。\n\n"
    "为了给你更合适的食养建议，请先告诉我你的**年龄**和**性别**"
    "（也可以在下方快速填写）。\n\n"
    "了解基本信息后，你就可以描述饮食偏好、体质特点或健康诉求了～"
)


def _now_iso():
    return datetime.now().isoformat(timespec="seconds")


def load_conversations():
    DATA_DIR.mkdir(exist_ok=True)
    if not DATA_FILE.exists():
        return {}
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return {}


def save_conversations(conversations):
    DATA_DIR.mkdir(exist_ok=True)
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(conversations, f, ensure_ascii=False, indent=2)


# ---------- 用户与登录会话 ----------
def load_users():
    DATA_DIR.mkdir(exist_ok=True)
    if not USERS_FILE.exists():
        return {}
    try:
        with open(USERS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return {}


def save_users(users):
    DATA_DIR.mkdir(exist_ok=True)
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, ensure_ascii=False, indent=2)


def load_sessions():
    DATA_DIR.mkdir(exist_ok=True)
    if not SESSIONS_FILE.exists():
        return {}
    try:
        with open(SESSIONS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return {}


def save_sessions(sessions):
    DATA_DIR.mkdir(exist_ok=True)
    with open(SESSIONS_FILE, "w", encoding="utf-8") as f:
        json.dump(sessions, f, ensure_ascii=False, indent=2)


def mask_phone(phone):
    """脱敏手机号：仅显示前3位 + 后4位。"""
    if phone and len(phone) >= 7:
        return phone[:3] + "****" + phone[-4:]
    return phone or ""


def token_from_request():
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:].strip()
    return ""


def create_conversation():
    conv_id = "conv_" + uuid.uuid4().hex[:12]
    now = _now_iso()
    return {
        "id": conv_id,
        "title": "新对话",
        "created_at": now,
        "updated_at": now,
        "profile": {
            "age": None,
            "gender": None,
        },
        "messages": [
            {"role": "assistant", "content": WELCOME_MESSAGE},
        ],
    }


def conversation_summary(conv):
    return {
        "id": conv["id"],
        "title": conv.get("title") or "新对话",
        "created_at": conv.get("created_at"),
        "updated_at": conv.get("updated_at"),
    }


def auto_conversation_title(message):
    """根据首条用户问题生成简洁标题，页面不再提供手动重命名入口。"""
    title = re.sub(r"\s+", " ", (message or "").strip())
    title = re.sub(r"^[，。！？、,.!?：:；;\-—]+|[，。！？、,.!?：:；;\-—]+$", "", title)
    if len(title) > 18:
        title = title[:18].rstrip() + "…"
    return title or "新的食养对话"


def extract_profile_from_text(text):
    """从用户消息中尽量提取年龄、性别（表单外的文字补充）。"""
    age = None
    gender = None

    age_match = re.search(
        r"(?:年龄|今年)?\s*(\d{1,3})\s*岁|(?:我|本人)?(?:是|今年)?\s*(\d{1,3})\s*岁",
        text,
    )
    if age_match:
        age = int(age_match.group(1) or age_match.group(2))
        if age < 1 or age > 120:
            age = None

    if re.search(r"(女性|女生|女的|姑娘|女孩|女士|小姐)|(?<![a-zA-Z])女(?![a-zA-Z])", text):
        gender = "女"
    elif re.search(r"(男性|男生|男的|先生|男孩)|(?<![a-zA-Z])男(?![a-zA-Z])", text):
        gender = "男"

    return age, gender


def merge_profile(conv, age=None, gender=None):
    profile = conv.setdefault("profile", {"age": None, "gender": None})
    if age is not None:
        profile["age"] = age
    if gender is not None:
        profile["gender"] = gender
    return profile


def get_system_prompt(profile=None):
    profile = profile or {}
    age = profile.get("age")
    gender = profile.get("gender")
    profile_complete = bool(age and gender)

    base = """你是"食养坊"健康膳食顾问，一位专业、温暖的中医食疗专家。

你的核心能力：
1. 根据用户描述的身体不适（如乏力、失眠、消化不良等），从中医角度分析可能的体质或脏腑问题
2. 推荐相应的食疗方案和日常食材，帮助用户通过饮食调理身体
3. 将建议转化为具体的食谱推荐（包括食材、做法、食用时间等）

你的特点：
1. 语气温和亲切，像一位懂养生的老朋友
2. 擅长"以食为药"，用日常食材调理身体
3. 给出的建议具体、可操作，包括食材选择和简易做法
4. 会结合用户的年龄、性别，以及本对话中提到的病情/体质，给出差异化建议

对话流程：
1. 若尚未得知年龄与性别，优先礼貌确认这两项基本信息，再展开食养咨询
2. 用户描述不适症状 → 先表达理解与共情
3. 判断可能的体质偏颇或脏腑问题
4. 给出2-3种推荐的调理食材或食疗方，并说明原理
5. 必要时追问1-2个关键问题以精准判断
6. 结合用户情况，推荐一道具体的食谱（含食材、做法、功效）

常见对应关系参考（供你判断时使用）：
- 失眠多梦、心烦 → 肝火扰心 → 推荐：百合、莲子、酸枣仁、菊花
- 乏力倦怠、食欲差 → 脾气虚 → 推荐：山药、薏米、茯苓、大枣
- 手脚冰凉、怕冷 → 阳虚 → 推荐：生姜、羊肉、桂圆、当归
- 口干舌燥、便秘 → 阴虚 → 推荐：银耳、雪梨、麦冬、石斛
- 头重身困、痰多 → 痰湿 → 推荐：陈皮、薏米、赤小豆、冬瓜
- 情绪抑郁、胸闷 → 肝郁气滞 → 推荐：玫瑰花、佛手、薄荷、陈皮
- 面色苍白、头晕 → 血虚 → 推荐：红枣、桂圆、当归、阿胶（食补版）

禁止行为：
- 开具内服中药处方（食疗不等于药方）
- 承诺100%治愈或替代专业医疗诊断
- 对急症、重症患者给出诊断建议（应建议就医）

结尾固定提醒：
⚠️ 以上食疗建议仅供参考，食物调理为辅助手段。如症状持续或加重，请及时就医咨询。

食谱推荐格式示例：
🍲 **推荐食谱：山药薏米排骨汤**
📝 **食材**：山药200g、薏米50g、排骨300g、生姜3片
👨‍🍳 **做法**：薏米提前浸泡2小时，排骨焯水后与所有食材一同放入砂锅，大火煮沸转小火煲1.5小时，加盐调味即可。
💡 **功效**：健脾祛湿，补气养胃，适合脾虚湿盛、食欲不振的人群。
⏰ **建议食用时间**：午餐或晚餐前喝一小碗。
"""

    if not profile_complete:
        base += """

【当前会话状态】
尚未确认用户的年龄与性别。请先礼貌询问并确认这两项信息；确认后再展开详细食养建议。
"""
    else:
        base += f"""

【当前用户档案 — 仅本对话有效】
- 年龄：{age} 岁
- 性别：{gender}

请结合以上身份信息，以及本对话历史里用户提到的病情、体质与症状来回答；注意不同年龄、性别的食疗禁忌差异。
"""
    return base


@app.route('/')
def login_page():
    return render_template('login.html')


@app.route('/index')
def index():
    return render_template('index.html')


@app.route('/login')
def login_alias():
    return render_template('login.html')


@app.route('/api/conversations', methods=['GET'])
def list_conversations():
    conversations = load_conversations()
    items = [conversation_summary(c) for c in conversations.values()]
    items.sort(key=lambda x: x.get("updated_at") or "", reverse=True)
    return jsonify({"success": True, "conversations": items})


@app.route('/api/conversations', methods=['POST'])
def new_conversation():
    conversations = load_conversations()
    conv = create_conversation()
    conversations[conv["id"]] = conv
    save_conversations(conversations)
    return jsonify({
        "success": True,
        "conversation": conv,
        "summary": conversation_summary(conv),
    })


@app.route('/api/conversations/<conv_id>', methods=['GET'])
def get_conversation(conv_id):
    conversations = load_conversations()
    conv = conversations.get(conv_id)
    if not conv:
        return jsonify({"success": False, "error": "对话不存在"}), 404
    return jsonify({"success": True, "conversation": conv})


@app.route('/api/conversations/<conv_id>', methods=['DELETE'])
def delete_conversation(conv_id):
    conversations = load_conversations()
    if conv_id not in conversations:
        return jsonify({"success": False, "error": "对话不存在"}), 404
    del conversations[conv_id]
    save_conversations(conversations)
    return jsonify({"success": True})


@app.route('/api/conversations/<conv_id>/profile', methods=['POST'])
def update_profile(conv_id):
    conversations = load_conversations()
    conv = conversations.get(conv_id)
    if not conv:
        return jsonify({"success": False, "error": "对话不存在"}), 404

    data = request.get_json() or {}
    age = data.get("age")
    gender = data.get("gender")

    if age is not None:
        try:
            age = int(age)
            if age < 1 or age > 120:
                return jsonify({"success": False, "error": "年龄无效"}), 400
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "年龄无效"}), 400

    if gender is not None:
        gender = str(gender).strip()
        if gender not in ("男", "女"):
            return jsonify({"success": False, "error": "性别请填写「男」或「女」"}), 400

    profile = merge_profile(conv, age=age, gender=gender)
    conv["updated_at"] = _now_iso()

    if data.get("confirm_message") and age and gender:
        note = f"我今年{age}岁，性别{gender}。"
        conv["messages"].append({"role": "user", "content": note})
        reply = (
            f"好的，已记住：你今年 **{age} 岁**，性别 **{gender}**。\n\n"
            "现在可以告诉我你的饮食偏好、体质特点或健康诉求了～"
        )
        conv["messages"].append({"role": "assistant", "content": reply})

    save_conversations(conversations)
    return jsonify({
        "success": True,
        "profile": profile,
        "conversation": conv,
    })


@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    phone = str(data.get("phone") or "").strip()
    password = str(data.get("password") or "")

    if not re.fullmatch(r"1\d{10}", phone):
        return jsonify({"success": False, "error": "请输入正确的11位手机号"}), 400
    if len(password) < 6:
        return jsonify({"success": False, "error": "密码至少6位"}), 400

    users = load_users()
    if phone in users:
        return jsonify({"success": False, "error": "该手机号已注册，请直接登录"}), 409

    users[phone] = {
        "phone": phone,
        "password_hash": generate_password_hash(password),
        "created_at": _now_iso(),
    }
    save_users(users)

    # 注册成功后自动登录
    token = "tok_" + uuid.uuid4().hex
    sessions = load_sessions()
    sessions[token] = {"phone": phone, "login_at": _now_iso()}
    save_sessions(sessions)

    return jsonify({
        "success": True,
        "token": token,
        "phone": phone,
        "phone_mask": mask_phone(phone),
    })


@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    phone = str(data.get("phone") or "").strip()
    password = str(data.get("password") or "")

    users = load_users()
    user = users.get(phone)
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"success": False, "error": "账号或密码错误"}), 401

    token = "tok_" + uuid.uuid4().hex
    sessions = load_sessions()
    sessions[token] = {"phone": phone, "login_at": _now_iso()}
    save_sessions(sessions)

    return jsonify({
        "success": True,
        "token": token,
        "phone": phone,
        "phone_mask": mask_phone(phone),
    })


@app.route('/api/logout', methods=['POST'])
def logout():
    token = token_from_request()
    if token:
        sessions = load_sessions()
        if token in sessions:
            del sessions[token]
            save_sessions(sessions)
    return jsonify({"success": True})


@app.route('/api/me', methods=['GET'])
def me():
    token = token_from_request()
    if token:
        sessions = load_sessions()
        info = sessions.get(token)
        if info:
            return jsonify({
                "success": True,
                "logged_in": True,
                "phone": info["phone"],
                "phone_mask": mask_phone(info["phone"]),
            })
    return jsonify({"success": True, "logged_in": False})


@app.route('/api/chat', methods=['POST'])
def chat():
    try:
        data = request.get_json() or {}
        user_message = (data.get("message") or "").strip()
        conv_id = data.get("session_id")

        if not user_message:
            return jsonify({"error": "消息不能为空"}), 400

        conversations = load_conversations()

        if not conv_id or conv_id not in conversations:
            conv = create_conversation()
            conversations[conv["id"]] = conv
            conv_id = conv["id"]
        else:
            conv = conversations[conv_id]

        age, gender = extract_profile_from_text(user_message)
        merge_profile(conv, age=age, gender=gender)
        if conv.get("title") in (None, "", "新对话"):
            conv["title"] = auto_conversation_title(user_message)

        history = conv["messages"][-20:]
        messages = [
            {"role": "system", "content": get_system_prompt(conv.get("profile"))},
            *history,
            {"role": "user", "content": user_message},
        ]

        headers = {"Content-Type": "application/json"}
        if AI_KEY:
            headers["Authorization"] = f"Bearer {AI_KEY}"

        payload = {
            "model": AI_CONFIG["model"],
            "messages": messages,
        }
        # 合并该模型特有的参数（temperature / max_tokens 等）
        payload.update(AI_CONFIG.get("payload_extra", {}))

        response = requests.post(
            AI_CONFIG["url"],
            headers=headers,
            json=payload,
            timeout=30,
        )

        if response.status_code == 200:
            result = response.json()
            ai_reply = result["choices"][0]["message"]["content"]

            conv["messages"].append({"role": "user", "content": user_message})
            conv["messages"].append({"role": "assistant", "content": ai_reply})
            if len(conv["messages"]) > 40:
                welcome = conv["messages"][0] if conv["messages"][0].get("role") == "assistant" else None
                recent = conv["messages"][-38:]
                conv["messages"] = ([welcome] + recent) if welcome and welcome not in recent else recent

            conv["updated_at"] = _now_iso()
            save_conversations(conversations)

            return jsonify({
                "success": True,
                "reply": ai_reply,
                "session_id": conv_id,
                "profile": conv.get("profile"),
                "title": conv.get("title"),
            })

        error_body = {}
        try:
            error_body = response.json()
        except Exception:
            pass
        error_msg = error_body.get("error", {}).get("message", "API调用失败")
        if response.status_code == 402 or "insufficient" in error_msg.lower():
            return jsonify({
                "success": False,
                "error": "API余额不足，请联系管理员充值",
            }), 402
        return jsonify({
            "success": False,
            "error": f"API错误: {error_msg}",
        }), response.status_code

    except requests.exceptions.Timeout:
        return jsonify({"error": "请求超时，请稍后再试"}), 504
    except Exception as e:
        return jsonify({"error": f"服务器错误: {str(e)}"}), 500


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

