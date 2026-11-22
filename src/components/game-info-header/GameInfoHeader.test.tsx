import { render, screen } from "@testing-library/react";
import GameInfoHeader from "./GameInfoHeader";
import type { RetroAchievementsGameWithAchievements } from "@/types/types";
import { en } from "@/translations/en";
import { formatDate } from "@/utils/dates";

const mockGameData = {
  ID: 1,
  Title: "Sly Cooper",
  ConsoleName: "PS2",
  ConsoleID: 21,
  ImageIcon: "/icon.png",
  ImageBoxArt: "/boxart.png",
  Publisher: "Sony",
  Developer: "Sucker Punch",
  Genre: "Platformer",
  Released: "2002",
  NumAwardedToUser: 5,
  NumAchievements: 10,
  UserCompletion: "50%",
  UserCompletionHardcore: "25%",
} as unknown as RetroAchievementsGameWithAchievements;

test("renders game title and info", () => {
  render(<GameInfoHeader gameData={mockGameData} />);
  expect(screen.getByText("Sly Cooper")).toBeInTheDocument();
  expect(screen.getByText("PS2")).toBeInTheDocument();
});

test("renders the Released/Developer/Publisher/Genre facts", () => {
  render(<GameInfoHeader gameData={mockGameData} />);
  const list = screen.getByText("Sly Cooper").closest("section")?.querySelector("dl");
  expect(list?.textContent).toContain("Sony");
  expect(list?.textContent).toContain("Sucker Punch");
  expect(list?.textContent).toContain("Platformer");
  expect(list?.textContent).toContain("2002");
});

test("renders without gameData", () => {
  const { container } = render(<GameInfoHeader />);
  expect(container.querySelector("section")).toBeInTheDocument();
});

// A tile's figure reads "5 / 10": the part, then the whole in a <small>.
const tile = (label: string) => screen.getAllByText(label).map((n) => n.closest("div")!).find((d) => d.querySelector("dd"))!.querySelector("dd")!;

test("renders achievements and points as tiles in the top-right column", () => {
  render(<GameInfoHeader gameData={mockGameData} />);
  expect(tile("Achievements").textContent).toBe("5 / 10");
});

test("highlights the achievements badge in success color once fully earned", () => {
  render(<GameInfoHeader gameData={{ ...mockGameData, NumAwardedToUser: 10 }} />);
  expect(tile("Achievements")).toHaveClass("text-success");
});

test("renders a points badge with earned/total when the game has achievements", () => {
  const gameData = {
    ...mockGameData,
    Achievements: {
      a: { Points: 10, DateEarned: "2024-01-01" },
      b: { Points: 5 },
    },
  } as unknown as RetroAchievementsGameWithAchievements;
  render(<GameInfoHeader gameData={gameData} />);
  expect(tile("Points").textContent).toBe("10 / 15");
});

test("does not render a points badge when the game has no achievement points", () => {
  render(<GameInfoHeader gameData={mockGameData} />);
  expect(screen.queryByText("Points")).not.toBeInTheDocument();
});

test("renders without console icon when ConsoleID not in CONSOLES", () => {
  render(<GameInfoHeader gameData={{ ...mockGameData, ConsoleID: 999 }} />);
  expect(screen.getByText("Sly Cooper")).toBeInTheDocument();
});

test("uses the localized 'View on RA' label instead of a hardcoded string", () => {
  render(<GameInfoHeader gameData={mockGameData} />);
  expect(screen.getByRole("link", { name: /View on RA/i })).toHaveAttribute(
    "href",
    "https://retroachievements.org/game/1"
  );
});

test("uses the localized hashes label instead of a hardcoded Spanish string", () => {
  render(<GameInfoHeader gameData={mockGameData} />);
  expect(screen.getByRole("button", { name: "Compatible hashes" })).toBeInTheDocument();
});

test("a mastered game says so instead of 'in progress'", () => {
  render(<GameInfoHeader gameData={{ ...mockGameData, NumAwardedToUser: 10, HighestAwardKind: 'mastered' } as never} />);
  expect(screen.queryByText(/in progress/i)).not.toBeInTheDocument();
  expect(screen.getByText(/mastered/i)).toBeInTheDocument();
});

test("an RA game can be pinned and hidden from its page, as on the other platforms", () => {
  render(<GameInfoHeader gameData={mockGameData} />);
  expect(screen.getByRole("button", { name: `${en.cards.hideGame}: Sly Cooper` })).toBeInTheDocument();
});

test("the last achievement is the newest unlock in the list, softcore or hardcore (#167)", () => {
  const withList = {
    ...mockGameData,
    Achievements: {
      1: { ID: 1, DateEarned: "2024-05-01 10:00:00", DateEarnedHardcore: "2024-05-01 10:00:00" },
      2: { ID: 2, DateEarned: "2025-02-03 12:00:00" },
      3: { ID: 3 },
    },
  } as unknown as RetroAchievementsGameWithAchievements;
  render(<GameInfoHeader gameData={withList} />);
  const list = screen.getByText("Sly Cooper").closest("section")?.querySelector("dl");
  expect(list?.textContent).toContain(`${en.gameInfoPage.lastAchievement}${formatDate("2025-02-03 12:00:00", "en")}`);
});

test("shows RA's own play time as a tile, like the other platforms (#227)", () => {
  render(<GameInfoHeader gameData={{ ...mockGameData, UserTotalPlaytime: 3600 } as never} />);
  expect(tile(en.steam.playtime).textContent).toBe("1 h");
});

test("draws no play time for 0 or a missing value", () => {
  const { rerender } = render(<GameInfoHeader gameData={{ ...mockGameData, UserTotalPlaytime: 0 } as never} />);
  expect(screen.queryByText(en.steam.playtime)).not.toBeInTheDocument();
  rerender(<GameInfoHeader gameData={mockGameData} />);
  expect(screen.queryByText(en.steam.playtime)).not.toBeInTheDocument();
});
