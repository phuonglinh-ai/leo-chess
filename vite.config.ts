import { defineConfig } from 'vitest/config';

/** GitHub Actions và Vercel tự đặt các biến này, không cần khai báo khóa hay biến riêng nào. */
function sourceUrl(env: NodeJS.ProcessEnv): string | null {
  const repo =
    env.GITHUB_REPOSITORY ??
    (env.VERCEL_GIT_REPO_OWNER && `${env.VERCEL_GIT_REPO_OWNER}/${env.VERCEL_GIT_REPO_SLUG}`);
  const commit = env.GITHUB_SHA ?? env.VERCEL_GIT_COMMIT_SHA;
  return repo && commit ? `https://github.com/${repo}/tree/${commit}` : null;
}

export default defineConfig({
  // Đường dẫn tương đối: cùng một bản build chạy ở thư mục con (GitHub Pages) lẫn gốc tên miền (Vercel).
  base: './',
  define: { __SOURCE_URL__: JSON.stringify(sourceUrl(process.env)) },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
