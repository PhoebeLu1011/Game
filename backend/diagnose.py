import psycopg2
import os
from dotenv import load_dotenv

# 手動加載環境變數
load_dotenv()
url = os.getenv("DATABASE_URL")

print(f"正在嘗試連線至: {url}")

try:
    conn = psycopg2.connect(url)
    print("✅ [成功] Python 已成功連結資料庫！")
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) FROM users;")
    print(f"✅ [成功] 讀取 users 表格正常，目前有 {cur.fetchone()[0]} 個使用者。")
    cur.close()
    conn.close()
except Exception as e:
    print("❌ [失敗] 報錯訊息如下：")
    print(str(e))