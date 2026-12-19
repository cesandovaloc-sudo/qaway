import"./rolldown-runtime-C0FnF6B9.js";import{t as e}from"./react-C21x__mS.js";import{t}from"./jsx-runtime-BdxMnOeJ.js";e();var n=t();function r({fullScreen:e=!0,text:t=``}){return(0,n.jsxs)(`div`,{className:`qaway-clean-loader-root ${e?`fullscreen`:`inline`}`,children:[(0,n.jsxs)(`div`,{className:`dots-container`,children:[(0,n.jsx)(`div`,{className:`dot`}),(0,n.jsx)(`div`,{className:`dot`}),(0,n.jsx)(`div`,{className:`dot`})]}),t&&(0,n.jsx)(`p`,{className:`qaway-loader-caption`,children:t}),(0,n.jsx)(`style`,{children:`
        .qaway-clean-loader-root {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #f7f7f8;
          width: 100%;
          user-select: none;
        }

        .qaway-clean-loader-root.fullscreen {
          min-height: 100vh;
          position: fixed;
          inset: 0;
          z-index: 9999;
        }

        .qaway-clean-loader-root.inline {
          min-height: 200px;
          padding: 40px 0;
        }

        /* From Uiverse.io by adamgiebl - Adapted for Qaway Lab */
        .dots-container {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .dot {
          height: 18px;
          width: 18px;
          margin-right: 12px;
          border-radius: 50%;
          background-color: #dbeafe;
          animation: qawayDotPulse 1.5s infinite ease-in-out;
        }

        .dot:last-child {
          margin-right: 0;
        }

        .dot:nth-child(1) {
          animation-delay: -0.3s;
        }

        .dot:nth-child(2) {
          animation-delay: -0.1s;
        }

        .dot:nth-child(3) {
          animation-delay: 0.1s;
        }

        @keyframes qawayDotPulse {
          0% {
            transform: scale(0.8);
            background-color: #dbeafe;
            box-shadow: 0 0 0 0 rgba(0, 87, 255, 0.35);
          }

          50% {
            transform: scale(1.22);
            background-color: var(--qw2-primary, #0057ff);
            box-shadow: 0 0 0 10px rgba(0, 87, 255, 0);
          }

          100% {
            transform: scale(0.8);
            background-color: #dbeafe;
            box-shadow: 0 0 0 0 rgba(0, 87, 255, 0.35);
          }
        }

        .qaway-loader-caption {
          margin-top: 22px;
          font-size: 13px;
          font-weight: 600;
          color: #73737b;
          letter-spacing: -0.2px;
          font-family: Inter, system-ui, -apple-system, sans-serif;
        }
      `})]})}export{r as t};