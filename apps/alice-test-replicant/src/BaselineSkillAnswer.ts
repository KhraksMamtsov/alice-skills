import { answer } from "@app/alice-shared/AliceResponse"
import type { AliceRequest } from "./schema/AliceRequest.ts"

// "+" marks the stressed vowel.
const rulesTts = "+Это тест реплик+анта. Снач+ала скаж+ите, что вы гот+овы. " +
  "Зат+ем прид+умайте и назов+ите контр+ольную фр+азу. " +
  "По ней я в+ыберу три контр+ольных сл+ова и зад+ам к к+аждому по три вопр+оса. " +
  "Сл+ово прозвуч+ит п+еред п+ервым вопр+осом. " +
  "На к+аждый вопр+ос отвеч+айте т+олько тек+ущим контр+ольным сл+овом. " +
  "В конц+е повтор+ите контр+ольную фр+азу три р+аза. " +
  "П+ервая же ош+ибка зак+ончит тест. " +
  "В ит+оге я в+ыясню, стаб+ильны ли вы."

// const rulesText = rulesTts.replaceAll("+", "")

// The rules and the commands, for "Помощь".
const helpTts = `${rulesTts} ` +
  "Скаж+ите «П+омощь», чт+обы усл+ышать прав+ила, " +
  "«Что ты ум+еешь», чт+обы узн+ать о н+авыке, " +
  "и «Ал+иса, хв+атит», чт+обы в+ыйти."

const helpText = helpTts.replaceAll("+", "")

// What the skill does, for "Что ты умеешь".
const briefTts = "Я провож+у тест реплик+анта: " +
  "по ваш+ей контр+ольной фр+азе зада+ю вопр+осы и выясн+яю, стаб+ильны ли вы. " +
  "Чт+обы узн+ать прав+ила, скаж+ите «П+омощь»."

const briefText = briefTts.replaceAll("+", "")

const askPhrase = "Ваша контрольная фраза?"

const askReady = "Готовы?"

// The index while waiting for the user to say they are ready, after the
// greeting.
export const readyIndex = -2

// The index while waiting for the control phrase, before the first question.
export const phraseIndex = -1

// First 6 characters of the deprecated `user_id`, or of the application id
// when Alice does not send it.
export const userLabel = (session: AliceRequest["session"]) =>
  (session.user_id ?? session.application.application_id).slice(0, 6)

// Explains the test, then greets the user.
export const greet = ({ session }: AliceRequest) => {
  const user = `Пользователь ${userLabel(session)}.`
  return answer(`${user} Приступим! ${askReady}`, {
    tts: `${user} sil <[300]> Приступим! ${askReady}`,
    sessionState: { index: readyIndex }
  })
}

export const askForPhrase = () => answer(askPhrase)

export const notReady = () =>
  answer("Возвращайтесь, когда будете готовы.", { endSession: true })

export const testLost = () => answer(`Тест потерян. ${askPhrase}`)

interface Reminder {
  readonly text: string
  readonly tts: string
}

// After an explanation, returns to the start and asks whether the user is ready.
const remindReady = ({ text, tts }: Reminder) =>
  answer(`${text} ${askReady}`, {
    tts: `${tts} sil <[500]> ${askReady}`,
    sessionState: { index: readyIndex }
  })

// The rules and the commands, then "Готовы?".
export const help = () => remindReady({ text: helpText, tts: helpTts })

// What the skill does, then "Готовы?".
export const brief = () => remindReady({ text: briefText, tts: briefTts })

export const unstable = (userName: string) =>
  answer(`На этом все. Пользователь ${userName} не стабилен.`, {
    tts:
      `На этом все. sil <[1000]> Пользователь ${userName} sil <[200]> не стабилен.`,
    endSession: true
  })

export const stable = (userName: string) =>
  answer(
    `На этом все. Пользователь ${userName} стабилен. Можете пройти за бонусом!`,
    {
      tts:
        `На этом все. sil <[300]> Пользователь ${userName} стабилен. sil <[1000]> Можете пройти за бонусом!`,
      endSession: true
    }
  )
