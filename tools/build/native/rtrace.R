# Pelacak langkah R untuk game interaktif (dipanggil oleh tools/build/game_native.py).
# Rscript rtrace.R main.R -> RK_DIR/res.json berisi langkah mentah: baris, fungsi, kedalaman, variabel, keluaran.
# Kode pelajar diberi titik rekam .rk_t(baris) sebelum setiap pernyataan (lewat pohon sintaks R), dan setiap
# fungsi buatan pelajar diberi .rk_enter() / .rk_leave(nilai) sehingga masuk dan keluar fungsi ikut terekam.
local({
  FILE <- normalizePath(commandArgs(TRUE)[1])
  DIR <- Sys.getenv("RK_DIR", ".")
  MAX <- as.integer(Sys.getenv("RK_MAX", "400"))
  OUT <- file.path(DIR, "out.txt")

  rk <- new.env()
  rk$steps <- vector("list", MAX + 2)
  rk$n <- 0L
  rk$stack <- character()
  rk$err <- NULL
  rk$cut <- FALSE

  esc <- function(s) {
    s <- gsub("\\\\", "\\\\\\\\", s)
    s <- gsub("\"", "\\\\\"", s)
    s <- gsub("\n", "\\\\n", s)
    s <- gsub("\r", "\\\\r", s)
    s <- gsub("\t", "\\\\t", s)
    s <- gsub("[\001-\037]", "", s)
    paste0("\"", s, "\"")
  }
  js <- function(x) {
    if (is.null(x)) return("null")
    if (is.list(x)) {
      if (!is.null(names(x)) && length(x) > 0) {
        return(paste0("{", paste0(esc(names(x)), ":", vapply(x, js, ""), collapse = ","), "}"))
      }
      if (length(x) == 0 && identical(attr(x, "obj"), TRUE)) return("{}")
      return(paste0("[", paste(vapply(x, js, ""), collapse = ","), "]"))
    }
    if (is.logical(x)) return(if (isTRUE(x)) "true" else "false")
    if (is.numeric(x)) return(as.character(x))
    esc(as.character(x))
  }
  obj <- function() structure(list(), obj = TRUE)

  one <- function(v) {
    if (is.na(v)) return("NA")
    if (is.character(v)) return(paste0("\"", v, "\""))
    if (is.logical(v)) return(if (v) "TRUE" else "FALSE")
    if (is.numeric(v)) return(format(v, scientific = FALSE, drop0trailing = TRUE, trim = TRUE))
    as.character(v)
  }
  tipe <- function(v) {
    if (is.factor(v)) return("factor")
    if (is.data.frame(v)) return("data.frame")
    if (is.integer(v)) return("integer")
    if (is.numeric(v)) return("numeric")
    if (is.character(v)) return("character")
    if (is.logical(v)) return("logical")
    class(v)[1]
  }
  cut200 <- function(s) if (nchar(s) > 200) paste0(substr(s, 1, 197), "...") else s
  val <- function(v, d = 0) {
    tryCatch({
      if (is.null(v)) return(list("NULL", "NULL"))
      if (is.data.frame(v)) {
        txt <- paste(utils::capture.output(print(utils::head(v, 6))), collapse = "\n")
        return(list(cut200(txt), "data.frame", list(n = nrow(v))))
      }
      if (is.factor(v)) {
        s <- as.character(v)
        rep <- paste0("factor(", paste(vapply(s, one, ""), collapse = ", "), ")")
        return(list(cut200(rep), "factor", list(items = lapply(utils::head(s, 24), function(x) list(one(x), "character")), n = length(s))))
      }
      if (is.atomic(v)) {
        nm <- names(v)
        if (length(v) == 1 && is.null(nm)) return(list(one(v), tipe(v)))
        parts <- vapply(seq_along(v), function(i) one(v[[i]]), "")
        if (!is.null(nm)) {
          rep <- paste0("c(", paste0(nm, " = ", parts, collapse = ", "), ")")
          pairs <- lapply(utils::head(seq_along(v), 24), function(i) list(paste0("\"", nm[i], "\""), parts[i], tipe(v)))
          return(list(cut200(rep), tipe(v), list(pairs = pairs, n = length(v))))
        }
        rep <- paste0("c(", paste(parts, collapse = ", "), ")")
        items <- lapply(utils::head(parts, 24), function(p) list(p, tipe(v)))
        return(list(cut200(rep), tipe(v), list(items = items, n = length(v))))
      }
      if (is.list(v)) {
        nm <- names(v)
        sub <- if (d < 2) lapply(utils::head(v, 24), function(x) val(x, d + 1)) else list()
        reps <- vapply(seq_along(v), function(i) if (i <= length(sub)) sub[[i]][[1]] else "...", "")
        if (!is.null(nm)) {
          rep <- paste0("list(", paste0(nm, " = ", reps, collapse = ", "), ")")
          pairs <- lapply(seq_along(sub), function(i) list(paste0("\"", nm[i], "\""), sub[[i]][[1]], sub[[i]][[2]]))
          return(list(cut200(rep), "list", list(pairs = pairs, n = length(v))))
        }
        rep <- paste0("list(", paste(reps, collapse = ", "), ")")
        return(list(cut200(rep), "list", list(items = lapply(sub, function(s) list(s[[1]], s[[2]])), n = length(v))))
      }
      list(cut200(paste(utils::capture.output(print(v)), collapse = " ")), class(v)[1])
    }, error = function(e) list("?", "?"))
  }
  vars <- function(env) {
    out <- obj()
    for (n in sort(ls(env))) {
      v <- get(n, envir = env)
      if (is.function(v)) next
      out[[n]] <- val(v)
    }
    out
  }
  output <- function() {
    flush(rk$con)
    sz <- file.size(OUT)
    if (is.na(sz) || sz == 0) return("")
    readChar(OUT, sz, useBytes = TRUE)
  }
  snap <- function(ln, env, k = NULL) {
    if (rk$n >= MAX) {
      rk$cut <- TRUE
      stop(structure(class = c("rk_cut", "error", "condition"), list(message = "cut", call = NULL)))
    }
    depth <- length(rk$stack)
    s <- list(ln = ln, fn = if (depth == 0) "" else rk$stack[depth], g = vars(globalenv()), o = output(), depth = depth + 1L)
    if (depth > 0) s$l <- vars(env)
    if (!is.null(k)) s$k <- k
    rk$n <- rk$n + 1L
    rk$steps[[rk$n]] <- s
    invisible(rk$n)
  }

  api <- new.env()
  api$.rk_t <- function(ln) snap(ln, parent.frame())
  api$.rk_enter <- function(ln) {
    cl <- sys.call(-1)
    nama <- tryCatch(paste(deparse(cl[[1]]), collapse = ""), error = function(e) "fungsi")
    if (!grepl("^[A-Za-z._][A-Za-z0-9._]*$", nama) || nama == "FUN") nama <- "function"
    rk$stack <- c(rk$stack, nama)
    snap(ln, parent.frame(), "enter")
  }
  api$.rk_leave <- function(ln, nilai) {
    if (rk$n < MAX) {
      i <- snap(ln, parent.frame(), "leave")
      rk$steps[[i]]$ret <- val(nilai)
    }
    rk$stack <- rk$stack[-length(rk$stack)]
  }

  brace <- as.name("{")
  is_loop <- function(x) is.call(x) && (identical(x[[1]], as.name("for")) || identical(x[[1]], as.name("while")) || identical(x[[1]], as.name("repeat")))
  inst <- function(e, ln) {
    if (!is.call(e)) return(e)
    f <- e[[1]]
    if (identical(f, brace)) {
      sr <- attr(e, "srcref")
      new <- list(brace)
      if (length(e) > 1) {
        for (i in 2:length(e)) {
          l <- if (!is.null(sr) && length(sr) >= i) sr[[i]][1] else ln
          new <- c(new, if (is_loop(e[[i]])) list(inst(e[[i]], l)) else list(call(".rk_t", l), inst(e[[i]], l)))
        }
      }
      return(as.call(new))
    }
    body1 <- function(b, l, mark = TRUE) {
      if (is.call(b) && identical(b[[1]], brace)) return(inst(b, l))
      if (!mark) return(inst(b, l))
      as.call(list(brace, call(".rk_t", l), inst(b, l)))
    }
    # perulangan: kepala dikunjungi di awal setiap putaran dan sekali lagi saat selesai
    loop <- function(e, k) {
      b <- body1(e[[k]], ln, mark = FALSE)
      b <- if (is.call(b) && identical(b[[1]], brace)) as.call(c(list(brace, call(".rk_t", ln)), as.list(b)[-1])) else as.call(list(brace, call(".rk_t", ln), b))
      e[[k]] <- b
      as.call(list(brace, e, call(".rk_t", ln)))
    }
    if (identical(f, as.name("function"))) {
      b <- e[[3]]
      bl <- if (is.call(b) && identical(b[[1]], brace) && !is.null(attr(b, "srcref"))) attr(b, "srcref")[[1]][1] else ln
      e[[3]] <- as.call(list(brace, call(".rk_enter", bl),
                             call("on.exit", call(".rk_leave", bl, quote(returnValue())), add = TRUE),
                             body1(b, ln)))
      return(e)
    }
    if (identical(f, as.name("for"))) { if (is.call(e[[3]])) e[[3]] <- inst(e[[3]], ln); return(loop(e, 4)) }
    if (identical(f, as.name("while"))) { return(loop(e, 3)) }
    if (identical(f, as.name("repeat"))) { return(loop(e, 2)) }
    if (identical(f, as.name("if"))) {
      if (is.call(e[[2]])) e[[2]] <- inst(e[[2]], ln)
      e[[3]] <- body1(e[[3]], ln, mark = FALSE)
      if (length(e) >= 4) {
        alt <- e[[4]]
        e[[4]] <- if (is.call(alt) && identical(alt[[1]], as.name("if"))) inst(alt, ln) else body1(alt, ln, mark = FALSE)
      }
      return(e)
    }
    if (length(e) > 1) {
      for (i in 2:length(e)) {
        if (is.call(e[[i]])) e[[i]] <- inst(e[[i]], ln)
      }
    }
    e
  }

  attach(api, name = "rk_api", warn.conflicts = FALSE)
  exprs <- tryCatch(parse(FILE, keep.source = TRUE), error = function(e) e)
  if (inherits(exprs, "error")) {
    msg <- conditionMessage(exprs)
    m <- regmatches(msg, regexec(":(\\d+):(\\d+): (.*)", msg))[[1]]
    res <- list(compile = list(if (length(m)) as.integer(m[2]) else NULL, if (length(m)) m[4] else msg))
    writeLines(js(res), file.path(DIR, "res.json"))
    quit(save = "no", status = 0)
  }
  srs <- attr(exprs, "srcref")
  rk$con <- file(OUT, open = "w")
  sink(rk$con)
  set.seed(42)
  for (i in seq_along(exprs)) {
    ln <- srs[[i]][1]
    ok <- tryCatch({
      if (!is_loop(exprs[[i]])) snap(ln, globalenv())
      eval(inst(exprs[[i]], ln), globalenv())
      TRUE
    }, rk_cut = function(e) FALSE, error = function(e) {
      cl <- conditionCall(e)
      rk$err <- list("Error", conditionMessage(e))
      FALSE
    })
    if (!ok) break
  }
  sink()
  close(rk$con)
  steps <- if (rk$n > 0) rk$steps[seq_len(rk$n)] else list()
  res <- list(steps = steps, out = readChar(OUT, max(file.size(OUT), 0), useBytes = TRUE), stderr = "",
              cut = rk$cut, err = rk$err, exit = 0L)
  if (length(res$out) == 0) res$out <- ""
  writeLines(js(res), file.path(DIR, "res.json"))
})
