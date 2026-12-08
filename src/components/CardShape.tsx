import { createContext, useContext } from "react";

/** The outline of the template: a rectangle by default, or a circle (button pins). Provided once, read wherever a card is drawn. */
export const CardShapeContext = createContext<"round" | undefined>(undefined);
export const useCardShape = () => useContext(CardShapeContext);
