// ── CHANGE IN App.js ──────────────────────────────────────────────────
// Replace the existing ROADMAP screen block with this updated version
// that passes onStartInterview so students without analysis can jump
// straight to the AI Interview from the LogicQuest Tree screen.
//
// FIND this block in App.js:
//
//   {currentScreen === 'ROADMAP' && (
//       <VisualDevelopmentPlan
//           onBack={() => setCurrentScreen('DECISION_HUB')}
//           onNavigateToPractice={() => setCurrentScreen('PRACTICE_DASHBOARD')}
//       />
//   )}
//
// REPLACE with:

{
    currentScreen === 'DECISION_HUB' && (
        <VisualDevelopmentPlan
            onBack={() => setCurrentScreen('DECISION_HUB')}
            onNavigateToPractice={() => setCurrentScreen('PRACTICE_DASHBOARD')}
            onStartInterview={() => setCurrentScreen('AI_INTERVIEW')}
        />
    )
}
