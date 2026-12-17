import { useEffect, useRef, useState } from "react";
import Footer from "../footer";

interface ChatMessage {
  author: "Você" | "HAL";
  text: string;
}

function Chat() {
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLUListElement>(null);
  const requestInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollTop = messagesEndRef.current.scrollHeight;
    }
  }, [chatHistory, isLoading]);

  async function sendRequest() {
    const rawText = requestInput.current?.value ?? "";
    const messageText = rawText.trim();

    if (!messageText) {
      window.alert("Digite algo para iniciar a conversa.");
      return;
    }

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

      if (!res.ok || !res.body) {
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
      setChatHistory((prev) => {
        const updated = [...prev];
        const lastIndex = updated.length - 1;
        if (lastIndex >= 0 && updated[lastIndex].author === "HAL") {
          updated[lastIndex] = {
            ...updated[lastIndex],
            text: "Não foi possível obter resposta agora. Tente novamente em instantes.",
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
      sendRequest();
    }
  };

  return (
    <>
      {chatHistory.length === 0 && isLoading ? (
        <div className="initial-text">
          <p>Carregando...</p>
        </div>
      ) : chatHistory.length === 0 && !isLoading ? (
        <div className="initial-text">
          <h1>HAL Chatbot</h1>
          <p>Para iniciar uma conversa, digite algo abaixo.</p>
        </div>
      ) : (
        <ul className="chat-history" ref={messagesEndRef}>
          {chatHistory.map((message, index) => (
            <li key={index} className={`message-${message.author}`}>
              <strong>{message.author}</strong>
              <p>{message.text}</p>
            </li>
          ))}
          {isLoading && <li>Carregando...</li>}
        </ul>
      )}

      <div className="fixed">
        <div className="input-group">
          <input
            ref={requestInput}
            type="text"
            placeholder="Digite algo..."
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            className="btn-send"
            onClick={sendRequest}
            disabled={isLoading}
          >
            ➜
          </button>
        </div>

        <Footer />
      </div>
    </>
  );
}

export default Chat;