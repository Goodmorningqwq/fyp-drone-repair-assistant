import base64
import json
import queue
import threading
import tkinter as tk
from tkinter import filedialog, messagebox
from tkinter.scrolledtext import ScrolledText
from pathlib import Path
from urllib import request, error
from verify_api import MODEL, URL, EFFORT, NoRedirect


def ask(history, observe=None):
    lines = (Path(__file__).parent.parent / ".env").read_text(encoding="utf-8-sig").splitlines()
    key = next((s.partition("=")[2].strip() for s in lines if s.startswith("FYP_API_KEY=")), "")
    if not key or not key.isascii() or not key.isprintable():
        raise RuntimeError("Check FYP_API_KEY in .env")
    if not URL.startswith("https://"):
        raise RuntimeError("Check FYP_API_URL in .env")
    body = dict(model=MODEL, input=history, reasoning={"effort": EFFORT}, store=False)
    req = request.Request(URL, json.dumps(body).encode(), headers={
        "Authorization": "Bearer " + key, "Content-Type": "application/json",
        "x-openai-actor-authorization": "local-image-extension"})
    with request.build_opener(NoRedirect()).open(req, timeout=180) as response:
        if observe:
            observe(http=response.status,status='Receiving')
        data = json.load(response)
    answer = data.get("output_text") or "\n".join(
        part.get("text") or part.get("refusal") or ""
        for item in data.get("output", []) if item.get("type") == "message"
        for part in item.get("content", []))
    if observe:
        usage=data.get('usage') or {}
        observe(returned=data.get('model'),finish=data.get('status'),
                input=usage.get('input_tokens'),output=usage.get('output_tokens'),total=usage.get('total_tokens'),
                reasoning=(usage.get('output_tokens_details') or {}).get('reasoning_tokens'),
                cached=(usage.get('input_tokens_details') or {}).get('cached_tokens'),
                answer=answer.replace(key,'[redacted]')[:3000])
    if not answer.strip():
        raise RuntimeError("No text returned. Try a shorter message or a smaller image.")
    tokens = ((data.get("usage") or {}).get("output_tokens_details") or {}).get("reasoning_tokens")
    return answer, f"{data.get('status','Done')}   /   Reasoning tokens reported  {tokens if tokens is not None else 'unknown'}"


class Chat:
    def __init__(self, root):
        self.root = root
        self.history = []
        self.image = None
        self.results = queue.Queue()
        root.title("FYP Chat")
        root.geometry("840x720")
        root.minsize(660, 510)
        bg = "#f1f5f6"
        root.configure(bg=bg, padx=22, pady=18)
        root.option_add("*Font", "{Segoe UI} 11")
        def row():
            frame = tk.Frame(root, bg=bg)
            frame.pack(fill="x", pady=6)
            return frame
        def button(frame, title, action, primary=False):
            b = tk.Button(frame, text=title, command=action, relief="flat", cursor="hand2",
                          padx=15, pady=6, bg="#09695e" if primary else "#dfe9ea",
                          fg="white" if primary else "#163440")
            b.pack(side="right" if primary else "left", padx=3)
            return b
        top = row()
        tk.Label(top, text="FYP Chat", font=("Segoe UI", 19, "bold"), bg=bg, fg="#143543").pack(side="left")
        tk.Label(top, text=f"{MODEL}    /    Reasoning effort   {EFFORT}", bg=bg, fg="#09695e").pack(side="right")
        tk.Label(row(), text="Each send includes this chat and its attachments via the AI service set in .env.",
                 bg=bg, fg="#49616a", font=("Segoe UI", 10)).pack(side="left")
        self.log = ScrolledText(root, wrap="word", height=6, relief="flat", padx=18, pady=16,
                                fg="#193842", state="disabled", spacing2=4)
        self.log.pack(fill="both", expand=True)
        self.log.tag_configure("title", foreground="#087469", font=("Segoe UI", 10, "bold"))
        info = row()
        self.status = tk.StringVar(value="Type a message or attach an image. Ctrl+Enter sends.")
        tk.Label(info, textvariable=self.status, bg=bg, fg="#49616a", font=("Segoe UI", 10)).pack(side="left")
        self.box = ScrolledText(root, height=4, wrap="word", relief="flat", padx=12, pady=10, undo=True)
        self.box.pack(fill="x")
        self.box.bind("<Control-Return>", self.send)
        bar = row()
        self.attach = button(bar, "Attach image", self.choose)
        self.clear = button(bar, "New chat", self.reset)
        self.submit = button(bar, "Send", self.send, True)
        self.file = tk.StringVar()
        tk.Label(bar, textvariable=self.file, bg=bg, fg="#09695e").pack(side="left", padx=8)
        self.reset()

    def write(self, title, text):
        self.log.config(state="normal")
        self.log.insert("end", title+"\n", "title")
        self.log.insert("end", text+"\n\n")
        self.log.config(state="disabled")
        self.log.see("end")

    def remove(self):
        self.image = None
        self.file.set("")
        self.attach.config(text="Attach image")

    def choose(self):
        if self.image:
            return self.remove()
        name = filedialog.askopenfilename(filetypes=[("Images", "*.png *.jpg *.jpeg *.webp")])
        if not name:
            return
        path = Path(name)
        try:
            if path.stat().st_size > 10*1024**2:
                return messagebox.showerror("Image too large", "Choose an image under 10 MB.")
            raw = path.read_bytes()
        except OSError:
            return messagebox.showerror("Image", "Could not read this file.")
        if raw.startswith(b"\x89PNG\r\n\x1a\n"):
            fmt = "png"
        elif raw.startswith(b"\xff\xd8\xff"):
            fmt = "jpeg"
        elif raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
            fmt = "webp"
        else:
            return messagebox.showerror("Image", "Select a PNG, JPEG or WebP image.")
        self.image = "data:image/"+fmt+";base64,"+base64.b64encode(raw).decode()
        self.file.set(path.name[:32])
        self.attach.config(text="Remove image")

    def reset(self):
        self.history.clear()
        self.log.config(state="normal")
        self.log.delete("1.0","end")
        self.log.config(state="disabled")
        self.box.delete("1.0","end")
        self.box.edit_reset()
        self.remove()
        self.write("GET STARTED", "Ask a question, send an image, or combine both. You can also paste text here in the message box below.")
        self.status.set("Enter adds a line. Ctrl+Enter sends.")
        self.box.focus_set()

    def send(self, event=None):
        text = self.box.get("1.0","end").strip()
        if self.submit["state"] == "disabled" or not (text or self.image):
            return "break"
        content = [{"type":"input_text","text":text or "Describe this image."}]
        if self.image:
            content.append({"type":"input_image","image_url":self.image})
        self.pending = {"role":"user","content":content}
        self.status.set("Waiting for the model…")
        for w in (self.attach,self.clear,self.submit,self.box):
            w.config(state="disabled")
        threading.Thread(target=self.worker, daemon=True).start()
        self.root.after(100,self.finish)
        return "break"

    def worker(self):
        try:
            result = ask(self.history+[self.pending])
        except error.HTTPError as exc:
            result = None, f"Gateway error HTTP {exc.code}. Your draft has been kept."
        except RuntimeError as exc:
            result = None, str(exc)
        except Exception as exc:
            result = None, f"Request failed ({type(exc).__name__}). Check .env and connection."
        self.results.put(result)

    def finish(self):
        try:
            answer, status = self.results.get_nowait()
        except queue.Empty:
            return self.root.after(100,self.finish)
        for w in (self.attach,self.clear,self.submit,self.box):
            w.config(state="normal")
        if answer:
            self.history.extend([self.pending, {"role":"assistant","content":answer}])
            self.write("YOU   "+self.file.get(),self.pending["content"][0]["text"])
            self.write(MODEL,answer)
            self.box.delete("1.0","end")
            self.remove()
        self.pending = None
        self.status.set(status)
        self.box.focus_set()


if __name__ == "__main__":
    window = tk.Tk()
    Chat(window)
    window.mainloop()
