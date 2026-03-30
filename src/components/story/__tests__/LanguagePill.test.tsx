/**
 * LanguagePill — unit tests
 * Covers: hidden when single language, renders pill when multiple, flag+code label,
 *         opens selector, calls onSelect, spinner during switch, active checkmark
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import LanguagePill from "../LanguagePill";

const TWO_LANGS = ["en", "es"];
const THREE_LANGS = ["en", "es", "fr"];

// ── Visibility ────────────────────────────────────────────────────────────────

describe("LanguagePill — visibility", () => {
  it("returns null when only one language is available", () => {
    const { queryByTestId } = render(
      <LanguagePill
        availableLanguages={["en"]}
        activeLanguage="en"
        onSelect={jest.fn()}
      />,
    );
    expect(queryByTestId("language-pill")).toBeNull();
  });

  it("renders when two or more languages are available", () => {
    const { getByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="en"
        onSelect={jest.fn()}
      />,
    );
    expect(getByTestId("language-pill")).toBeTruthy();
  });

  it("returns null when availableLanguages is empty", () => {
    const { queryByTestId } = render(
      <LanguagePill
        availableLanguages={[]}
        activeLanguage="en"
        onSelect={jest.fn()}
      />,
    );
    expect(queryByTestId("language-pill")).toBeNull();
  });
});

// ── Label ─────────────────────────────────────────────────────────────────────

describe("LanguagePill — label", () => {
  it("shows flag emoji and uppercase code for active language", () => {
    const { getByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="es"
        onSelect={jest.fn()}
      />,
    );
    const label = getByTestId("language-pill-label").props.children;
    expect(label).toContain("🇪🇸");
    expect(label).toContain("ES");
  });

  it("falls back to globe emoji for unknown language codes", () => {
    const { getByTestId } = render(
      <LanguagePill
        availableLanguages={["en", "xx"]}
        activeLanguage="xx"
        onSelect={jest.fn()}
      />,
    );
    expect(getByTestId("language-pill-label").props.children).toContain("🌐");
  });
});

// ── Spinner ───────────────────────────────────────────────────────────────────

describe("LanguagePill — switching state", () => {
  it("shows spinner and hides label when isSwitching=true", () => {
    const { getByTestId, queryByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="en"
        onSelect={jest.fn()}
        isSwitching
      />,
    );
    expect(getByTestId("language-pill-spinner")).toBeTruthy();
    expect(queryByTestId("language-pill-label")).toBeNull();
  });
});

// ── Selector ──────────────────────────────────────────────────────────────────

describe("LanguagePill — selector", () => {
  it("opens language selector modal on pill tap", () => {
    const { getByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="en"
        onSelect={jest.fn()}
      />,
    );
    fireEvent.press(getByTestId("language-pill"));
    expect(getByTestId("language-selector-sheet")).toBeTruthy();
  });

  it("renders an option row for each available language", () => {
    const { getByTestId } = render(
      <LanguagePill
        availableLanguages={THREE_LANGS}
        activeLanguage="en"
        onSelect={jest.fn()}
      />,
    );
    fireEvent.press(getByTestId("language-pill"));
    expect(getByTestId("language-option-en")).toBeTruthy();
    expect(getByTestId("language-option-es")).toBeTruthy();
    expect(getByTestId("language-option-fr")).toBeTruthy();
  });

  it("calls onSelect with the tapped language code", () => {
    const onSelect = jest.fn();
    const { getByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="en"
        onSelect={onSelect}
      />,
    );
    fireEvent.press(getByTestId("language-pill"));
    fireEvent.press(getByTestId("language-option-es"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("es");
  });

  it("does NOT call onSelect when tapping already-active language", () => {
    const onSelect = jest.fn();
    const { getByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="en"
        onSelect={onSelect}
      />,
    );
    fireEvent.press(getByTestId("language-pill"));
    fireEvent.press(getByTestId("language-option-en"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("closes selector on backdrop tap without calling onSelect", () => {
    const onSelect = jest.fn();
    const { getByTestId, queryByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="en"
        onSelect={onSelect}
      />,
    );
    fireEvent.press(getByTestId("language-pill"));
    fireEvent.press(getByTestId("language-selector-backdrop"));
    expect(onSelect).not.toHaveBeenCalled();
    expect(queryByTestId("language-selector-sheet")).toBeFalsy();
  });

  it("does not open selector when isSwitching=true", () => {
    const { getByTestId, queryByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="en"
        onSelect={jest.fn()}
        isSwitching
      />,
    );
    fireEvent.press(getByTestId("language-pill"));
    expect(queryByTestId("language-selector-sheet")).toBeFalsy();
  });
});

// ── Custom testID ─────────────────────────────────────────────────────────────

describe("LanguagePill — testID", () => {
  it("accepts custom testID prop", () => {
    const { getByTestId } = render(
      <LanguagePill
        availableLanguages={TWO_LANGS}
        activeLanguage="en"
        onSelect={jest.fn()}
        testID="my-lang-pill"
      />,
    );
    expect(getByTestId("my-lang-pill")).toBeTruthy();
  });
});
