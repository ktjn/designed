import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { I18nProvider } from "../designed-provider/i18n-provider";
import { Field } from "../field/field";
import { Fieldset } from "../fieldset/fieldset";
import { FileUpload } from "./file-upload";

// jsdom has no DragEvent constructor, so fireEvent.dragLeave cannot carry
// relatedTarget; dispatch a plain Event with the property patched on instead.
function dragLeave(target: HTMLElement, relatedTarget: EventTarget | null) {
  const event = new Event("dragleave", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "relatedTarget", { value: relatedTarget });
  fireEvent(target, event);
}

describe("FileUpload", () => {
  it("selects files, removes one, and syncs remaining files via DataTransfer", async () => {
    const user = userEvent.setup();
    const onFilesChange = vi.fn();
    const syncedBatches: string[][] = [];
    const originalDataTransfer = globalThis.DataTransfer;

    class MockDataTransfer {
      private list: File[] = [];
      items = {
        add: (file: File) => {
          this.list.push(file);
        },
      };
      get files() {
        syncedBatches.push(this.list.map((f) => f.name));
        return this.list as unknown as FileList;
      }
    }

    globalThis.DataTransfer =
      MockDataTransfer as unknown as typeof DataTransfer;
    const filesSetter = vi
      .spyOn(HTMLInputElement.prototype, "files", "set")
      .mockImplementation(() => {});

    try {
      render(
        <Field>
          <Field.Label>Attachments</Field.Label>
          <FileUpload
            name="attachments"
            multiple
            onFilesChange={onFilesChange}
          />
        </Field>,
      );

      const input = screen.getByLabelText("Attachments") as HTMLInputElement;
      const fileA = new File(["hello"], "report.pdf", {
        type: "application/pdf",
      });
      const fileB = new File(["world"], "notes.txt", { type: "text/plain" });

      fireEvent.change(input, { target: { files: [fileA, fileB] } });
      expect(onFilesChange).toHaveBeenCalledWith([fileA, fileB]);
      expect(screen.getByText("report.pdf")).toBeTruthy();
      expect(screen.getByText("notes.txt")).toBeTruthy();

      await user.click(
        screen.getByRole("button", { name: "Remove report.pdf" }),
      );
      expect(onFilesChange).toHaveBeenLastCalledWith([fileB]);
      expect(screen.queryByText("report.pdf")).toBeNull();
      expect(syncedBatches.at(-1)).toEqual(["notes.txt"]);

      const dropzone = screen
        .getByText("Choose files or drag and drop")
        .closest('[data-slot="file-upload-dropzone"]') as HTMLElement;
      const fileC = new File(["dropped"], "invoice.pdf", {
        type: "application/pdf",
      });
      fireEvent.drop(dropzone, { dataTransfer: { files: [fileC] } });
      expect(onFilesChange).toHaveBeenLastCalledWith([fileB, fileC]);
      expect(syncedBatches.at(-1)).toEqual(["notes.txt", "invoice.pdf"]);
    } finally {
      filesSetter.mockRestore();
      globalThis.DataTransfer = originalDataTransfer;
    }
  });

  it("supports localized remove labels via getRemoveLabel and inherits Field disabled", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Field>
        <Field.Label>Bilagor</Field.Label>
        <FileUpload
          prompt="Välj filer eller dra och släpp"
          getRemoveLabel={(file) => `Ta bort ${file.name}`}
        />
      </Field>,
    );

    const input = screen.getByLabelText("Bilagor") as HTMLInputElement;
    const file = new File(["hej"], "kvitto.pdf", { type: "application/pdf" });
    await user.upload(input, file);
    expect(
      screen.getByRole("button", { name: "Ta bort kvitto.pdf" }),
    ).toBeTruthy();

    rerender(
      <Field disabled>
        <Field.Label>Bilagor</Field.Label>
        <FileUpload
          prompt="Välj filer eller dra och släpp"
          getRemoveLabel={(f) => `Ta bort ${f.name}`}
        />
      </Field>,
    );
    expect(
      (screen.getByLabelText("Bilagor") as HTMLInputElement).disabled,
    ).toBe(true);
  });

  it("reflects invalid state from Field context", () => {
    render(
      <Field invalid>
        <Field.Label>Resume</Field.Label>
        <FileUpload accept=".pdf" />
        <Field.Error>Upload a PDF file.</Field.Error>
      </Field>,
    );
    const input = screen.getByLabelText("Resume");
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("filters dropped files against the accept attribute", () => {
    const onFilesChange = vi.fn();
    render(
      <Field>
        <Field.Label>Documents</Field.Label>
        <FileUpload
          multiple
          accept=".pdf,image/*,text/csv"
          onFilesChange={onFilesChange}
        />
      </Field>,
    );
    const dropzone = screen
      .getByText("Choose files or drag and drop")
      .closest('[data-slot="file-upload-dropzone"]') as HTMLElement;
    const pdf = new File(["pdf"], "Report.PDF", { type: "application/pdf" });
    const png = new File(["png"], "photo.png", { type: "image/png" });
    const csv = new File(["a,b"], "data.csv", { type: "text/csv" });
    const exe = new File(["bin"], "script.exe", {
      type: "application/x-msdownload",
    });

    fireEvent.drop(dropzone, { dataTransfer: { files: [pdf, png, csv, exe] } });
    expect(onFilesChange).toHaveBeenCalledWith([pdf, png, csv]);
    expect(screen.queryByText("script.exe")).toBeNull();
  });

  it("reports files rejected by accept filtering via onFilesRejected", () => {
    const onFilesChange = vi.fn();
    const onFilesRejected = vi.fn();
    render(
      <Field>
        <Field.Label>Documents</Field.Label>
        <FileUpload
          multiple
          accept=".pdf"
          onFilesChange={onFilesChange}
          onFilesRejected={onFilesRejected}
        />
      </Field>,
    );
    const dropzone = screen
      .getByText("Choose files or drag and drop")
      .closest('[data-slot="file-upload-dropzone"]') as HTMLElement;
    const pdf = new File(["pdf"], "report.pdf", { type: "application/pdf" });
    const exe = new File(["bin"], "script.exe", {
      type: "application/x-msdownload",
    });

    fireEvent.drop(dropzone, { dataTransfer: { files: [pdf, exe] } });
    expect(onFilesChange).toHaveBeenCalledWith([pdf]);
    expect(onFilesRejected).toHaveBeenCalledWith([exe]);
  });

  it("renders custom file items via renderItem", async () => {
    const user = userEvent.setup();
    render(
      <Field>
        <Field.Label>Documents</Field.Label>
        <FileUpload renderItem={(file) => <span>Custom: {file.name}</span>} />
      </Field>,
    );
    const input = screen.getByLabelText("Documents") as HTMLInputElement;
    const file = new File(["pdf"], "report.pdf", { type: "application/pdf" });
    await user.upload(input, file);
    expect(screen.getByText("Custom: report.pdf")).toBeTruthy();
  });

  it("has no automatically detectable accessibility violations", async () => {
    const { container } = render(
      <Field>
        <Field.Label>Documents</Field.Label>
        <FileUpload />
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("filters selected files via accept and calls onFilesRejected in handleChange", () => {
    const onFilesChange = vi.fn();
    const onFilesRejected = vi.fn();
    render(
      <Field>
        <Field.Label>Documents</Field.Label>
        <FileUpload
          multiple
          accept=".pdf"
          onFilesChange={onFilesChange}
          onFilesRejected={onFilesRejected}
        />
      </Field>,
    );
    const input = screen.getByLabelText("Documents") as HTMLInputElement;
    const pdf = new File(["pdf"], "report.pdf", { type: "application/pdf" });
    const exe = new File(["bin"], "malware.exe", {
      type: "application/x-msdownload",
    });

    fireEvent.change(input, { target: { files: [pdf, exe] } });
    expect(onFilesChange).toHaveBeenCalledWith([pdf]);
    expect(onFilesRejected).toHaveBeenCalledWith([exe]);
  });

  it("does not clear dragging state when dragleave enters a child element", () => {
    render(<FileUpload aria-label="Documents" />);
    const prompt = screen.getByText("Choose files or drag and drop");
    const dropzone = prompt.closest(
      '[data-slot="file-upload-dropzone"]',
    ) as HTMLElement;

    fireEvent.dragOver(dropzone);
    expect(dropzone.hasAttribute("data-dragging")).toBe(true);

    dragLeave(dropzone, prompt);
    expect(dropzone.hasAttribute("data-dragging")).toBe(true);

    dragLeave(dropzone, document.body);
    expect(dropzone.hasAttribute("data-dragging")).toBe(false);
  });

  it("does not optimistically mutate input.files when controlled parent rejects dropped files", () => {
    const syncedBatches: string[][] = [];
    const originalDataTransfer = globalThis.DataTransfer;
    class MockDataTransfer {
      private list: File[] = [];
      items = {
        add: (file: File) => {
          this.list.push(file);
        },
      };
      get files() {
        syncedBatches.push(this.list.map((f) => f.name));
        return this.list as unknown as FileList;
      }
    }
    globalThis.DataTransfer =
      MockDataTransfer as unknown as typeof DataTransfer;
    const filesSetter = vi
      .spyOn(HTMLInputElement.prototype, "files", "set")
      .mockImplementation(() => {});

    try {
      const initialFile = new File(["a"], "existing.pdf", {
        type: "application/pdf",
      });
      const rejectedFile = new File(["b"], "rejected.pdf", {
        type: "application/pdf",
      });
      const onFilesChange = vi.fn();
      render(
        <FileUpload
          aria-label="Documents"
          multiple
          files={[initialFile]}
          onFilesChange={onFilesChange}
        />,
      );
      syncedBatches.length = 0;

      const dropzone = screen
        .getByText("Choose files or drag and drop")
        .closest('[data-slot="file-upload-dropzone"]') as HTMLElement;
      fireEvent.drop(dropzone, { dataTransfer: { files: [rejectedFile] } });

      expect(onFilesChange).toHaveBeenCalledWith([initialFile, rejectedFile]);
      expect(syncedBatches).not.toContainEqual([
        "existing.pdf",
        "rejected.pdf",
      ]);
    } finally {
      filesSetter.mockRestore();
      globalThis.DataTransfer = originalDataTransfer;
    }
  });

  it("renders duplicate files without duplicate React key warnings", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const dupA = new File(["same"], "dup.txt", {
        type: "text/plain",
        lastModified: 1000,
      });
      const dupB = new File(["same"], "dup.txt", {
        type: "text/plain",
        lastModified: 1000,
      });
      render(<FileUpload aria-label="Documents" files={[dupA, dupB]} />);
      expect(screen.getAllByText("dup.txt")).toHaveLength(2);
      const keyWarnings = errorSpy.mock.calls.filter((args) =>
        String(args[0]).includes("same key"),
      );
      expect(keyWarnings).toHaveLength(0);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("renders numeric hint 0, uses I18nProvider chooseFiles, merges aria-describedby, and inherits Fieldset disabled", () => {
    render(
      <Fieldset disabled>
        <FileUpload aria-label="Locked upload" />
      </Fieldset>,
    );
    expect(
      (screen.getByLabelText("Locked upload") as HTMLInputElement).disabled,
    ).toBe(true);

    render(
      <I18nProvider messages={{ chooseFiles: "Välj filer" }}>
        <Field>
          <Field.Label>Docs</Field.Label>
          <Field.Description>Max 5MB</Field.Description>
          <FileUpload hint={0} aria-describedby="extra-desc" />
        </Field>
      </I18nProvider>,
    );
    expect(screen.getByText("Välj filer")).toBeTruthy();
    expect(screen.getByText("0")).toBeTruthy();
    const input = screen.getByLabelText("Docs");
    const desc = screen.getByText("Max 5MB");
    expect(input.getAttribute("aria-describedby")).toContain("extra-desc");
    expect(input.getAttribute("aria-describedby")).toContain(desc.id);
  });
});
