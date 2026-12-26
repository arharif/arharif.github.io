export const save = (name: string, data: unknown) => {
  const a = document.createElement("a");
  a.download = "X1-" + name + ".json";
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
