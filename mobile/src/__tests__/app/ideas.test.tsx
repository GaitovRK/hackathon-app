import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { Dimensions, StyleSheet } from "react-native";
import { Provider } from "react-redux";
import IdeasScreen from "@/app/ideas";
import { mockIdeas, mockItems } from "@/dev/previews";
import type { IdeasRequest, IdeasResponse, Item } from "@/services/api/types";
import { spacing } from "@/theme/tokens";
import { makeStore, type AppStore } from "@/store";
import { api } from "@/store/api";
import { ideasReceived } from "@/store/ideasSlice";
import { sessionReady } from "@/store/sessionSlice";

jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() } }));

const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
const brief: IdeasRequest = { occasion: "work", vibe: "relaxed", formality: 3, date: "2026-12-28" };
const full: IdeasResponse = { date: "2026-12-28", occasion: "work", vibe: "relaxed", formality: 3, isPro: false, ideas: mockIdeas, locked: [], lockedCount: 0, freeVisible: 3, proMax: 12, closetTooSmall: false, missing: [] };
const noShoes: IdeasResponse = { ...full, ideas: [], closetTooSmall: true, missing: ["shoes"] };
const withoutShoes = mockItems.filter((i) => i.category !== "shoes");

let store: AppStore;
let items: Item[] = mockItems;
let ideasStatus = 201;

const renderIdeas = async (b: IdeasRequest, result: IdeasResponse) => {
  store = makeStore();
  store.dispatch(sessionReady({ token: "jwt", userId: "u1" }));
  store.dispatch(ideasReceived({ brief: b, result }));
  await render(
    <Provider store={store}>
      <IdeasScreen />
    </Provider>,
  );
};

describe("IdeasScreen", () => {
  beforeEach(() => {
    items = mockItems;
    ideasStatus = 201;
    globalThis.fetch = jest.fn((input: RequestInfo | URL) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.endsWith("/items")) return json(items);
      if (url.endsWith("/outfits/ideas")) return json(ideasStatus === 201 ? full : {}, ideasStatus);
      return json({}, 404);
    }) as unknown as typeof fetch;
  });
  afterEach(() => {
    store.dispatch(api.util.resetApiState());
  });

  it("shows the brief with Edit for ordinary ideas", async () => {
    await renderIdeas(brief, full);
    expect(screen.getByTestId("ideas-brief")).toBeTruthy();
    expect(screen.queryByTestId("ideas-anchor")).toBeNull();
  });

  it("fits two cards side by side between the page gutters", async () => {
    await renderIdeas(brief, full);
    const { width } = StyleSheet.flatten(screen.getByTestId(`idea-${mockIdeas[0].key}`).parent!.props.style);
    const { gap } = StyleSheet.flatten(screen.getByTestId("ideas-grid").props.style);
    expect(width * 2 + gap).toBeLessThanOrEqual(Dimensions.get("window").width - spacing.gutter * 2);
  });

  it("shows the garment the ideas are built around instead of the brief", async () => {
    await renderIdeas({ ...brief, anchorItemId: "i1" }, full);
    await waitFor(() => expect(screen.getByTestId("ideas-anchor")).toBeTruthy());
    expect(screen.getByText("Built around this · Work")).toBeTruthy();
    expect(screen.queryByTestId("ideas-brief")).toBeNull();
    expect(screen.getByTestId("ideas-grid")).toBeTruthy();
  });

  it("says what to add when the closet is too small, with both ways to add it", async () => {
    items = withoutShoes;
    await renderIdeas({ ...brief, anchorItemId: "i1" }, noShoes);
    expect(screen.getByText("Add shoes to style this")).toBeTruthy();
    expect(screen.queryByTestId("ideas-save")).toBeNull();
    await fireEvent.press(screen.getByTestId("ideas-add-photo"));
    expect(router.push).toHaveBeenCalledWith("/add-photo");
    await fireEvent.press(screen.getByTestId("ideas-add-basics"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/onboarding/closet", params: { mode: "add" } });
  });

  it("only asks for what is still missing after one of two pieces was added", async () => {
    items = withoutShoes;
    await renderIdeas({ ...brief, anchorItemId: "i1" }, { ...noShoes, missing: ["bottom", "shoes"] });
    await waitFor(() => expect(screen.getByText("Add shoes to style this")).toBeTruthy());
  });

  it("builds the ideas once the missing piece is in the closet", async () => {
    items = withoutShoes;
    await renderIdeas({ ...brief, anchorItemId: "i1" }, noShoes);
    await waitFor(() => expect(screen.getByTestId("ideas-anchor")).toBeTruthy());
    items = mockItems;
    await act(async () => void store.dispatch(api.util.invalidateTags([{ type: "Item", id: "LIST" }])));
    await waitFor(() => expect(screen.getByTestId("ideas-grid")).toBeTruthy());
    expect(screen.queryByTestId("ideas-missing")).toBeNull();
  });

  it("tries again when a dress is added instead of the missing top and bottom", async () => {
    items = mockItems.filter((i) => i.category === "shoes");
    await renderIdeas({ ...brief, anchorItemId: "i3" }, { ...noShoes, missing: ["top", "bottom"] });
    await waitFor(() => expect(screen.getByTestId("ideas-anchor")).toBeTruthy());
    expect(screen.getByText("Add a top and a bottom to style this")).toBeTruthy();
    items = mockItems.filter((i) => i.category === "shoes" || i.category === "dress");
    await act(async () => void store.dispatch(api.util.invalidateTags([{ type: "Item", id: "LIST" }])));
    await waitFor(() => expect(screen.getByTestId("ideas-grid")).toBeTruthy());
  });

  it("offers a retry when that rebuild fails", async () => {
    ideasStatus = 500;
    await renderIdeas({ ...brief, anchorItemId: "i1" }, noShoes);
    await waitFor(() => expect(screen.getByTestId("ideas-retry")).toBeTruthy());
    ideasStatus = 201;
    await fireEvent.press(screen.getByTestId("ideas-retry"));
    await waitFor(() => expect(screen.getByTestId("ideas-grid")).toBeTruthy());
  });
});
