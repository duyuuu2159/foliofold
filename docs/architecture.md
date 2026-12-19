# How the paper folds

`impose` returns ordered faces containing zero-based image indices or `null`.
For a padded count N and zero-based sheet s, take a = 2s and b = N−1−a.
The front contains [b,a], the back [a+1,b−1]. Mirror each pair for a right-edge
binding. A single page remains a front cover. Reading proofs stay in index order.

`place` computes a rectangular clip box, a centered image and a folio baseline
in PDF points, from the lower left. The preview flips the Y coordinate and
uses the same clip and image extents. The editor rotates and flattens the
pixels before export; the library expects pre-rotated RGB JPEG inputs.

`pdf` emits PDF 1.4 catalog, page tree, base font, image XObjects, pages and
content streams. It uses byte offsets, not string indices, for streams and
the classic cross-reference table. The library checks input shape and JPEG
boundary markers, not complete JPEG validity: pass known-good compressed
images with matching dimensions. The editor produces fresh JPEGs itself.

Unit tests simulate folding the full count, binding and blank-placement
matrix, recover object offsets and verify byte lengths. Optional browser tests
also check a non-square imported image after rotation. The sample poster
contact sheet in this folder is a rasterization of the actual exported PDF.
