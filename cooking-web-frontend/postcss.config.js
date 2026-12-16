// CRA では暗黙に読み込まれていた Tailwind / Autoprefixer を、Vite では PostCSS の設定で明示する
export default {
    plugins: {
        tailwindcss: {},
        autoprefixer: {},
    },
};
