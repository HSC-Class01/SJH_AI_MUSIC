import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SONAR AI | Music Preference Agent",
  description: "뉴스, 공개 연구 및 산업 설문 자료를 근거로 AI 음악 선호도와 대중 인식을 분석하는 에이전트",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
