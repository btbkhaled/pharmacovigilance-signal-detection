# Independent R calculation of the 2 x 2 disproportionality metrics.
# This checks the Python implementation, not the clinical interpretation.

a <- 11440
b <- 51467
c <- 18556
d <- 1387842

aa <- a + 0.5
bb <- b + 0.5
cc <- c + 0.5
dd <- d + 0.5
ror <- (aa * dd) / (bb * cc)
prr <- (aa / (aa + bb)) / (cc / (cc + dd))
chi <- (a + b + c + d) * (abs(a * d - b * c) - (a + b + c + d) / 2)^2 /
  ((a + b) * (c + d) * (a + c) * (b + d))

cat(sprintf("R ROR: %.6f\n", ror))
cat(sprintf("R PRR: %.6f\n", prr))
cat(sprintf("R chi-square: %.6f\n", chi))

stopifnot(abs(ror - 16.624785) < 1e-4)
stopifnot(abs(prr - 13.783249) < 1e-4)
stopifnot(chi > 0)
cat("R cross-check passed.\n")
