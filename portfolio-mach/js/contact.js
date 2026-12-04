(() => {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  const familyName = form.elements.namedItem("familyName");
  const name = form.elements.namedItem("name");
  const email = form.elements.namedItem("email");
  const phone = form.elements.namedItem("phone");
  const message = form.elements.namedItem("message");
  const copyButton = form.querySelector("[data-contact-copy]");
  const downloadButton = form.querySelector("[data-contact-download]");
  const status = form.querySelector("[data-contact-status]");
  const fallback = form.querySelector("[data-contact-fallback]");
  const fallbackText = fallback.querySelector("textarea");

  function prepareDraft() {
    name.setCustomValidity(name.value.trim() ? "" : "Nhập tên của bạn.");
    message.setCustomValidity(message.value.trim() ? "" : "Nhập nội dung lời nhắn.");
    if (!form.reportValidity()) return "";

    const details = [
      "Họ và tên: " + [familyName.value.trim(), name.value.trim()].filter(Boolean).join(" "),
      "Email: " + email.value.trim(),
    ];
    if (phone.value.trim()) details.push("Số điện thoại: " + phone.value.trim());

    return ["Lời nhắn cho MẠCH.", details.join("\n"), message.value.trim()].join("\n\n");
  }

  form.addEventListener("input", (event) => {
    event.target.setCustomValidity?.("");
    fallback.hidden = true;
    downloadButton.hidden = true;
    status.textContent = "";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const draft = prepareDraft();
    if (!draft) return;
    downloadButton.hidden = false;

    try {
      await navigator.clipboard.writeText(draft);
      fallback.hidden = true;
      status.textContent = "Đã sao chép bản nháp.";
    } catch {
      fallbackText.value = draft;
      fallback.hidden = false;
      fallbackText.focus();
      fallbackText.select();
      status.textContent = "Bạn có thể sao chép phần bản nháp đang được chọn.";
    }
  });

  downloadButton.addEventListener("click", () => {
    const draft = prepareDraft();
    if (!draft) return;

    const url = URL.createObjectURL(new Blob([draft + "\n"], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "loi-nhan-mach.txt";
    form.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = "Đã chuẩn bị tệp bản nháp.";
  });

  copyButton.disabled = false;
  downloadButton.disabled = false;
})();
