# API proxy trên Render

## Deploy
1. Tạo repo GitHub (BẮT BUỘC private), upload các file này.
2. Render > New > Blueprint, chọn repo.
3. Bấm Apply. Key đã gắn sẵn trong server.mjs, nên repo BẮT BUỘC để private.

## Chạy trên máy
    node server.mjs

## API (thay URL và PROXY_KEY)
    curl https://TEN-APP.onrender.com/models -H "Authorization: Bearer px-c9096abe856df0ab777240ccd41534e650be7c3a64a88ff7"

    curl https://TEN-APP.onrender.com/chat \
      -H "Authorization: Bearer px-c9096abe856df0ab777240ccd41534e650be7c3a64a88ff7" -H "Content-Type: application/json" \
      -d '{"message":"Xin chào","model":"claude-opus-5.5"}'

Thêm "stream": true để nhận từng phần.
App tương thích OpenAI: Base URL = https://TEN-APP.onrender.com/v1, API Key = px-c9096abe856df0ab777240ccd41534e650be7c3a64a88ff7.
