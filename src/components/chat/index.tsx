import { useEffect, useRef, useState } from "react";
import Header from "../header";
import Footer from "../footer";

interface ChatMessage {
  author: "Você" | "HAL";
  text: string;
}

function Chat() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLUListElement>(null);
  const requestInput = useRef<HTMLInputElement>(null);

  const canSend = !isLoading && /[\p{L}\p{N}]/u.test(inputValue.trim());

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollTop = messagesEndRef.current.scrollHeight;
    }
  }, [chatHistory, isLoading]);

  function handleToggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  async function sendRequest() {
    if (!canSend) {
      return;
    }

    const messageText = inputValue.trim();
    setInputValue("");
    setIsLoading(true);

    if (requestInput.current) {
      requestInput.current.value = "";
    }

    setIsLoading(true);

    setChatHistory((prev) => [
      ...prev,
      { author: "Você", text: messageText },
      { author: "HAL", text: "" },
    ]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: messageText }),
      });

      if (!res.ok) {
        let serverMessage = "Erro na resposta do servidor";
        try {
          const errorData = (await res.json()) as { error?: string };
          if (errorData.error) {
            serverMessage = errorData.error;
          }
        } catch {
          // Mantém mensagem padrão se o corpo não for JSON
        }
        throw new Error(serverMessage);
      }

      if (!res.body) {
        throw new Error("Erro na resposta do servidor");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";
      let finished = false;

      while (!finished) {
        const { done, value } = await reader.read();
        finished = done;

        if (value) {
          accumulated += decoder.decode(value, { stream: !done });
          const currentText = accumulated;

          setChatHistory((prev) => {
            const updated = [...prev];
            const lastIndex = updated.length - 1;
            if (lastIndex >= 0 && updated[lastIndex].author === "HAL") {
              updated[lastIndex] = { ...updated[lastIndex], text: currentText };
            }
            return updated;
          });
        }
      }
    } catch (error) {
      console.error("Erro ao enviar a mensagem:", error);
      const friendlyMessage =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível obter resposta agora. Tente novamente em instantes.";

      setChatHistory((prev) => {
        const updated = [...prev];
        const lastIndex = updated.length - 1;
        if (lastIndex >= 0 && updated[lastIndex].author === "HAL") {
          updated[lastIndex] = {
            ...updated[lastIndex],
            text: friendlyMessage,
          };
        }
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (canSend) {
        sendRequest();
      }
    }
  };

  return (
    <div className="chat-shell">
      <Header theme={theme} onToggleTheme={handleToggleTheme} />

      <main className="chat-main">
        {chatHistory.length === 0 && !isLoading ? (
          <div className="initial-text">
            <h1>HAL Chatbot</h1>
            <p>Para iniciar uma conversa, digite algo abaixo.</p>
          </div>
        ) : (
          <ul className="chat-history" ref={messagesEndRef}>
            {chatHistory.map((message, index) => {
              const isBot = message.author === "HAL";
              const showPlaceholder = isBot && !message.text && isLoading;

              return (
                <li
                  key={index}
                  className={`message-row ${isBot ? "message-hal" : "message-user"}`}
                >
                  {isBot && (
                    <img
                      src="/hal-9000.png"
                      alt="HAL"
                      className="message-avatar"
                    />
                  )}
                  <div className="message-bubble">
                    <span className="message-author">{message.author}</span>
                    <p>{showPlaceholder ? "Digitando..." : message.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <div className="chat-composer">
        <div className="input-group">
          <input
            ref={requestInput}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Digite algo..."
            onKeyDown={handleKeyDown}
            disabled={isLoading}
          />
          <button
            type="button"
            className="btn-send"
            onClick={sendRequest}
            disabled={!canSend}
          >
            ➜
          </button>
        </div>

        <Footer />
      </div>
    </div>
  );
}

export default Chat;